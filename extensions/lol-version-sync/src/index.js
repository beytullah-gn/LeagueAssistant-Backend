import {
  fetchChampionCatalog,
  fetchLatestVersionDescriptor,
  resolveSyncConfig,
} from "./sync.js";

const JOB_NAME = "lol-version-sync";

function buildAdminAccountability(env) {
  const accountability = {
    admin: true,
  };

  if (env.ADMIN_USER_ID) {
    accountability.id = env.ADMIN_USER_ID;
  }

  return accountability;
}

function formatError(error) {
  if (error instanceof Error) {
    return error.stack || error.message;
  }

  return String(error);
}

export default ({ init, schedule }, { services, getSchema, env, logger }) => {
  const { ItemsService } = services;
  const config = resolveSyncConfig(env);
  const accountability = buildAdminAccountability(env);
  let activeRun = false;
  const collectionAvailabilityCache = new Map();

  async function getItemsService(collection) {
    return new ItemsService(collection, {
      schema: await getSchema(),
      accountability,
    });
  }

  function schemaHasCollection(schema, collection) {
    if (!schema) {
      return false;
    }

    if (Array.isArray(schema.collections)) {
      return schema.collections.some(
        (entry) => entry === collection || entry?.collection === collection
      );
    }

    if (schema.collections && typeof schema.collections === "object") {
      return collection in schema.collections;
    }

    return collection in schema;
  }

  async function collectionExists(collection) {
    if (collectionAvailabilityCache.has(collection)) {
      return collectionAvailabilityCache.get(collection);
    }

    const exists = schemaHasCollection(await getSchema(), collection);
    collectionAvailabilityCache.set(collection, exists);
    return exists;
  }

  async function syncCollectionsReady() {
    const requiredCollections = ["champions", "lol_patches", "lol_sync_runs"];
    const results = await Promise.all(
      requiredCollections.map((collection) => collectionExists(collection))
    );

    return results.every(Boolean);
  }

  async function readAllItems(service, fields, filter = {}) {
    const items = [];
    let page = 1;

    while (true) {
      const batch = await service.readByQuery({
        fields,
        filter,
        limit: 100,
        page,
      });

      items.push(...batch);

      if (batch.length < 100) {
        break;
      }

      page += 1;
    }

    return items;
  }

  async function createRunLog({ source, startedAt }) {
    const runsService = await getItemsService("lol_sync_runs");

    return runsService.createOne({
      job_name: JOB_NAME,
      status: "running",
      source,
      started_at: startedAt,
    });
  }

  async function finishRunLog(id, payload) {
    if (!id) {
      return;
    }

    const runsService = await getItemsService("lol_sync_runs");
    await runsService.updateOne(id, payload);
  }

  async function hasPatchData() {
    const patchesService = await getItemsService("lol_patches");
    const items = await patchesService.readByQuery({
      fields: ["id"],
      limit: 1,
    });

    return items.length > 0;
  }

  async function synchronizeChampionCatalog(version, trigger) {
    const championsService = await getItemsService("champions");
    const [catalog, existingChampions] = await Promise.all([
      fetchChampionCatalog(version, config.timeoutMs),
      readAllItems(championsService, ["id", "slug", "patch_version"]),
    ]);
    const existingBySlug = new Map(
      existingChampions.map((item) => [item.slug, item])
    );
    const catalogSlugs = new Set(catalog.map((item) => item.slug));
    let created = 0;
    let updated = 0;
    let archived = 0;

    for (const record of catalog) {
      const existingChampion = existingBySlug.get(record.slug);

      if (existingChampion) {
        await championsService.updateOne(existingChampion.id, record);
        updated += 1;
      } else {
        await championsService.createOne(record);
        created += 1;
      }
    }

    for (const existingChampion of existingChampions) {
      if (catalogSlugs.has(existingChampion.slug)) {
        continue;
      }

      await championsService.updateOne(existingChampion.id, {
        status: "archived",
        is_active: false,
        patch_version: version,
      });
      archived += 1;
    }

    logger.info(
      `[${JOB_NAME}] Champion catalog synced for ${version}. Created: ${created}, updated: ${updated}, archived: ${archived}. Trigger: ${trigger}.`
    );

    return {
      status: created > 0 || updated > 0 || archived > 0 ? "success" : "skipped",
      created,
      updated,
      archived,
      total: catalog.length,
      message: `Champion catalog synced for ${version}. Created ${created}, updated ${updated}, archived ${archived}.`,
    };
  }

  async function clearCurrentFlags(patchesService, keepId = null) {
    const currentItems = await patchesService.readByQuery({
      fields: ["id"],
      filter: {
        is_current: {
          _eq: true,
        },
      },
      limit: 200,
    });

    for (const item of currentItems) {
      if (keepId && item.id === keepId) {
        continue;
      }

      await patchesService.updateOne(item.id, {
        is_current: false,
      });
    }
  }

  async function synchronizeLatestVersion(trigger) {
    if (!config.enabled) {
      logger.info(
        `[${JOB_NAME}] Sync skipped because LOL_VERSION_SYNC_ENABLED is false.`
      );
      return;
    }

    if (!(await syncCollectionsReady())) {
      logger.warn(
        `[${JOB_NAME}] Sync skipped because required collections are missing.`
      );
      return;
    }

    if (activeRun) {
      logger.warn(
        `[${JOB_NAME}] Sync skipped because another run is already active.`
      );
      return;
    }

    activeRun = true;
    const startedAt = new Date();
    let runId = null;

    try {
      runId = await createRunLog({
        source: config.source,
        startedAt,
      });

      const latest = await fetchLatestVersionDescriptor(config);
      const patchesService = await getItemsService("lol_patches");
      const existingItems = await patchesService.readByQuery({
        fields: ["id", "version", "is_current"],
        filter: {
          version: {
            _eq: latest.version,
          },
        },
        limit: 1,
      });

      const existingItem = existingItems[0];

      if (existingItem?.is_current === true) {
        const catalogSync = await synchronizeChampionCatalog(
          latest.version,
          trigger
        );

        await finishRunLog(runId, {
          status: catalogSync.status,
          latest_version: latest.version,
          finished_at: new Date(),
          message: `Version ${latest.version} is already current. Trigger: ${trigger}. ${catalogSync.message}`,
        });

        logger.info(
          `[${JOB_NAME}] Version ${latest.version} is already current. ${catalogSync.message}`
        );
        return;
      }

      await clearCurrentFlags(patchesService, existingItem?.id ?? null);

      if (existingItem) {
        await patchesService.updateOne(existingItem.id, {
          major: latest.major,
          minor: latest.minor,
          region: latest.region,
          source: latest.source,
          is_current: true,
          synced_at: latest.syncedAt,
        });
      } else {
        await patchesService.createOne({
          version: latest.version,
          major: latest.major,
          minor: latest.minor,
          region: latest.region,
          source: latest.source,
          is_current: true,
          synced_at: latest.syncedAt,
        });
      }

      const catalogSync = await synchronizeChampionCatalog(
        latest.version,
        trigger
      );

      await finishRunLog(runId, {
        status: "success",
        latest_version: latest.version,
        finished_at: new Date(),
        message: `Version ${latest.version} synced successfully. Trigger: ${trigger}. Source: ${latest.sourceUrl}. ${catalogSync.message}`,
      });

      logger.info(
        `[${JOB_NAME}] Version ${latest.version} synced successfully via ${trigger}.`
      );
    } catch (error) {
      const details = formatError(error);

      logger.error(`[${JOB_NAME}] Sync failed: ${details}`);

      await finishRunLog(runId, {
        status: "failed",
        finished_at: new Date(),
        message: `Version sync failed. Trigger: ${trigger}.`,
        error_details: details,
      });
    } finally {
      activeRun = false;
    }
  }

  schedule(config.cron, async () => {
    await synchronizeLatestVersion("schedule");
  });

  init("app.after", async () => {
    if (!config.enabled) {
      logger.info(
        `[${JOB_NAME}] Startup sync disabled because LOL_VERSION_SYNC_ENABLED is false.`
      );
      return;
    }

    if (!(await syncCollectionsReady())) {
      logger.warn(
        `[${JOB_NAME}] Startup sync skipped because required collections are missing.`
      );
      return;
    }

    const shouldBootstrap = config.runOnStart || !(await hasPatchData());

    if (!shouldBootstrap) {
      logger.info(`[${JOB_NAME}] Startup bootstrap skipped.`);
      return;
    }

    await synchronizeLatestVersion("startup");
  });
};
