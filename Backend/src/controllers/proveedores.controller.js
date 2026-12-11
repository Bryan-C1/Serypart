const ProveedorModel = require('../models/proveedores.model');

async function getAll(req, res, next) {
  try {
    const rows = await ProveedorModel.getAll();
    res.json(rows);
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const row = await ProveedorModel.getById(req.params.id);
    if (!row) return res.status(404).json({ message: 'No encontrado' });
    res.json(row);
  } catch (err) { next(err); }
} 

async function create(req, res, next) {
  try {
    const row = await ProveedorModel.create(req.body);
    res.status(201).json(row);
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const row = await ProveedorModel.update(req.params.id, req.body);
    if (!row) return res.status(404).json({ message: 'No encontrado' });
    res.json(row);
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const result = await ProveedorModel.remove(req.params.id);
    if (!result) return res.status(404).json({ message: 'No encontrado' });
    return res.status(204).send();
  } catch (err) { next(err); }
}

module.exports = { getAll, getById, create, update, remove };
