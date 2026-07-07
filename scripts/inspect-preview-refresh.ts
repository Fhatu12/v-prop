import {
  closePreviewRefreshClient,
  inspectPreviewRefresh,
} from "../prisma/preview-refresh";

inspectPreviewRefresh()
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
