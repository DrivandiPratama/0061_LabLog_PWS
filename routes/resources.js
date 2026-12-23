const router = require("express").Router();
const resourceController = require("../controllers/resourceController");
const { resources } = require("../services/resources");

for (const resource of resources) {
  const controller = resourceController(resource);
  const path = "/" + resource.path;
  router.get(path, controller.list);
  router.post(path, controller.create);
  router.get(path + "/search", controller.search);
  if (resource.parent) {
    const key = resource.parent.model.primaryKeyAttribute;
    router.get(path + "/" + resource.parentPath + "/:" + key, controller.list);
  }
  router.get(path + "/:id", controller.detail);
  router.put(path + "/:id", controller.update);
  router.delete(path + "/:id", controller.remove);
}

module.exports = router;
