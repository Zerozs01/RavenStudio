import("./src/components/editor/useTiptapConfig.js")
  .then(() => console.log("Import useTiptapConfig SUCCESS!"))
  .catch(err => {
    console.error("Import useTiptapConfig FAILED:");
    console.error(err);
  });
