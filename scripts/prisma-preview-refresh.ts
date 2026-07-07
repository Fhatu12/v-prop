import { closePreviewRefreshClient, runPreviewRefresh } from "../prisma/preview-refresh";

const apply = process.argv.includes("--apply");

runPreviewRefresh({ apply })
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePreviewRefreshClient();
  });
