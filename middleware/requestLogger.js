export const requestLogger = (req, res, next) => {
  console.log(`\n[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  console.log("Response Status Code:", res.statusCode);

  if (Object.keys(req.params).length > 0) {
    console.log("Params:", req.params);
  }
  if (Object.keys(req.query).length > 0) {
    console.log("Query:", req.query);
  }
  if (req.body && Object.keys(req.body).length > 0) {
    console.log("Body:", req.body);
  }

  next();
};
