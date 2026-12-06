const prisma = require("../config/prisma");

/**
 * createNotification — insert an in-app notification record.
 *
 * @param {number}  userId    - Recipient user ID
 * @param {string}  message   - Notification text shown in the UI
 * @param {string}  type      - NotificationType enum value
 * @param {number|null} projectId - Optional related project ID
 */
const createNotification = async (userId, message, type, projectId = null) => {
  try {
    await prisma.notification.create({
      data: {
        userId,
        message,
        type,
        relatedProjectId: projectId || null,
      },
    });
  } catch (err) {
    // Log silently — never let notification failure break the caller
    console.error("[Notification] Failed to create:", err.message);
  }
};

module.exports = { createNotification };
