const express = require('express');
const asyncHandler = require('../../shared/asyncHandler');

const crearRouter = (servicio) => {
  const router = express.Router();

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      res.json(await servicio.login(req.body));
    })
  );

  return router;
};

module.exports = crearRouter;
