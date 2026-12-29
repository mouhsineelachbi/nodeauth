"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const assert = strict_1.default;
const users_1 = __importDefault(require("../models/users"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
(0, node_test_1.default)("User model requires name, email, and password hash", () => {
    const user = new users_1.default({});
    const error = user.validateSync();
    assert.ok(error.errors.name);
    assert.ok(error.errors.email);
    assert.ok(error.errors.passwordHash);
});
(0, node_test_1.default)("User model normalizes email", () => {
    const user = new users_1.default({
        name: "Test User",
        email: "  USER@Example.COM ",
        passwordHash: "hashed-password",
    });
    assert.equal(user.email, "user@example.com");
    assert.equal(user.name, "Test User");
});
(0, node_test_1.default)("User model changes a valid password", async () => {
    const user = new users_1.default({
        name: "Test User",
        email: "test@example.com",
        passwordHash: await bcryptjs_1.default.hash("old-password", 12),
    });
    await user.changePassword("old-password", "new-password", "new-password");
    assert.equal(await bcryptjs_1.default.compare("new-password", user.passwordHash), true);
    assert.equal(await bcryptjs_1.default.compare("old-password", user.passwordHash), false);
});
(0, node_test_1.default)("User model rejects an incorrect current password", async () => {
    const user = new users_1.default({
        name: "Test User",
        email: "test@example.com",
        passwordHash: await bcryptjs_1.default.hash("old-password", 12),
    });
    await assert.rejects(user.changePassword("wrong-password", "new-password", "new-password"), /current password is incorrect/i);
});
(0, node_test_1.default)("User model rejects mismatched or short passwords", async () => {
    const user = new users_1.default({
        name: "Test User",
        email: "test@example.com",
        passwordHash: await bcryptjs_1.default.hash("old-password", 12),
    });
    await assert.rejects(user.changePassword("old-password", "short", "short"), /at least 8 characters/i);
    await assert.rejects(user.changePassword("old-password", "new-password", "different-password"), /do not match/i);
});
//# sourceMappingURL=users.test.js.map