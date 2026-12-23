const { ownedBy, textSearch } = require("../services/resources");
const { parseId, parseBody, parseQuery } = require("../services/resourceValidation");

async function findOwned(resource, userId, id) {
  const where = { [resource.model.primaryKeyAttribute]: id };
  const row = await resource.model.findOne(ownedBy(resource, userId, where));
  if (!row) {
    throw Object.assign(new Error(resource.label + " tidak ditemukan."), { status: 404 });
  }
  return row;
}

function resourceController(resource) {
  const { model, parent, label } = resource;
  const parentKey = parent?.model.primaryKeyAttribute;

  function success(res, action, data, code = 200) {
    res.status(code).json({ status: "success", message: label + " berhasil " + action + ".", data });
  }

  function list(searchRequired = false) {
    return async (req, res) => {
      const userId = req.user.id_user;
      const legacyTitle = searchRequired && resource.path === "dokumentasi" ? req.query.judul : undefined;
      const query = parseQuery(req.query.q ?? legacyTitle, searchRequired);
      const where = query ? textSearch(resource, query) : {};
      if (parent && req.params[parentKey] !== undefined) {
        const parentId = parseId(req.params[parentKey]);
        await findOwned(parent, userId, parentId);
        where[parentKey] = parentId;
      }
      const rows = await model.findAll({
        ...ownedBy(resource, userId, where),
        order: [[model.primaryKeyAttribute, "DESC"]]
      });
      success(res, "ditampilkan", rows);
    };
  }

  async function create(req, res) {
    const values = parseBody(resource, req.body, true);
    if (parent) await findOwned(parent, req.user.id_user, values[parentKey]);
    else values.id_user = req.user.id_user;
    const row = await model.create(values);
    success(res, "ditambahkan", row, 201);
  }

  async function detail(req, res) {
    const row = await findOwned(resource, req.user.id_user, parseId(req.params.id));
    success(res, "ditampilkan", row);
  }

  async function update(req, res) {
    const values = parseBody(resource, req.body, false);
    const row = await findOwned(resource, req.user.id_user, parseId(req.params.id));
    if (model.rawAttributes.updated_at) values.updated_at = new Date();
    await row.update(values);
    success(res, "diperbarui", row);
  }

  async function remove(req, res) {
    const row = await findOwned(resource, req.user.id_user, parseId(req.params.id));
    await row.destroy();
    success(res, "dihapus", null);
  }

  return { list: list(), search: list(true), create, detail, update, remove };
}

module.exports = resourceController;
