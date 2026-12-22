const auditLogModel = require("../models/audit-log.model")

async function logAudit(userId, action, resourceType, resourceId, details = {}) {
    await auditLogModel.create({
        user: userId,
        action,
        resourceType,
        resourceId,
        details
    })
}

module.exports = {
    logAudit
}
