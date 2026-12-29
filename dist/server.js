"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
exports.start = start;
require("reflect-metadata");
const dotenv_1 = __importDefault(require("dotenv"));
const express_1 = __importDefault(require("express"));
const express_ejs_layouts_1 = __importDefault(require("express-ejs-layouts"));
const body_parser_1 = __importDefault(require("body-parser"));
const session = require("express-session");
const connect_mongo_1 = require("connect-mongo");
const node_path_1 = __importDefault(require("node:path"));
const data_source_1 = require("./orm/data-source");
const index_1 = __importDefault(require("./routers/index"));
const authors_1 = __importDefault(require("./routers/authors"));
if (process.env.NODE_ENV !== "production") {
    dotenv_1.default.config();
}
const app = (0, express_1.default)();
exports.app = app;
app
    .set("view engine", "ejs")
    .set("views", node_path_1.default.join(process.cwd(), "views"))
    .set("layout", "layouts/layout")
    .use(express_ejs_layouts_1.default)
    .use(express_1.default.static(node_path_1.default.join(process.cwd(), "public")))
    .use(body_parser_1.default.urlencoded({ limit: "10mb", extended: false }))
    .use(session({
    secret: process.env.SESSION_SECRET || "development-session-secret",
    resave: false,
    saveUninitialized: false,
    store: process.env.NODE_ENV === "production" &&
        process.env.DB_TYPE === "mongodb" &&
        process.env.DATABASE_URL
        ? connect_mongo_1.MongoStore.create({ mongoUrl: process.env.DATABASE_URL })
        : undefined,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
    },
}))
    .use((req, res, next) => {
    res.locals.currentUser = req.session && req.session.user
        ? req.session.user
        : null;
    next();
});
app.use("/", index_1.default);
app.use("/authors", authors_1.default);
function start() {
    if (process.env.DATABASE_URL) {
        (0, data_source_1.initializeDatabase)()
            .then(() => console.log("Connected to database"))
            .catch((error) => console.error(error));
    }
    else {
        console.error("DATABASE_URL is not configured");
    }
    return app.listen(process.env.PORT || 3000);
}
if (require.main === module) {
    start();
}
//# sourceMappingURL=server.js.map