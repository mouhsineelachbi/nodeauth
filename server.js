if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}
const express = require("express");
const app = express();
const expressLayouts = require("express-ejs-layouts");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");

// Routers
const indexRouter = require("./routers/index");
const authorRouter = require("./routers/authors");

app
  .set("view engine", "ejs")

  .set("views", __dirname + "/views")

  .set("layout", "layouts/layout")

  .use(expressLayouts)

  .use(express.static("public"))

  .use(bodyParser.urlencoded({ limit: "10mb", extended: false }));

app.use("/", indexRouter);
app.use("/authors", authorRouter);

function start() {
  if (process.env.DATABASE_URL) {
    mongoose.connect(process.env.DATABASE_URL);

    const db = mongoose.connection;
    db.on("error", (error) => console.error(error));
    db.once("open", () => console.log("Connected to database"));
  } else {
    console.error("DATABASE_URL is not configured");
  }

  return app.listen(process.env.PORT || 3000);
}

if (require.main === module) {
  start();
}

module.exports = { app, start };
