export const clients = new Map();

export const sendEvent = (userId, data) => {
  if (clients.has(userId)) {
    const userClients = clients.get(userId);
    userClients.forEach((client) => {
      try {
        client.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch (err) {
        console.error("Error sending event:", err);
      }
    });
  }
};

export const sendEventToAll = (data) => {
  clients.forEach((userClients) => {
    userClients.forEach((client) => {
      try {
        client.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch (err) {
        console.error("Error sending event:", err);
      }
    });
  });
};
