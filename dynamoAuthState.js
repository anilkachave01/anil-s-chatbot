const AWS = require("aws-sdk");
AWS.config.update({
  region: "ap-southeast-2",
  maxRetries: 3
});

const { initAuthCreds } = require("@whiskeysockets/baileys");

AWS.config.update({
  region: "ap-southeast-2"
});

const dynamoDB = new AWS.DynamoDB.DocumentClient();

const BufferJSON = {
  replacer: (_, value) => {
    if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
      return { type: "Buffer", data: Buffer.from(value).toString("base64") };
    }
    return value;
  },
  reviver: (_, value) => {
    if (value?.type === "Buffer") {
      return Buffer.from(value.data, "base64");
    }
    return value;
  }
};

module.exports = async function useDynamoDBAuthState(tableName) {
  const write = async (id, data) => {
    const item = JSON.parse(JSON.stringify(data, BufferJSON.replacer));
    await dynamoDB.put({
      TableName: tableName,
      Item: { id, data: item }
    }).promise();
  };

  const read = async (id) => {
    const res = await dynamoDB.get({
      TableName: tableName,
      Key: { id }
    }).promise();

    return res.Item
      ? JSON.parse(JSON.stringify(res.Item.data), BufferJSON.reviver)
      : null;
  };

  const creds = (await read("creds")) || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {};
          for (const id of ids) {
            const value = await read(`${type}-${id}`);
            if (value) data[id] = value;
          }
          return data;
        },
        set: async (data) => {
          for (const type in data) {
            for (const id in data[type]) {
              await write(`${type}-${id}`, data[type][id]);
            }
          }
        }
      }
    },
    saveCreds: async () => {
      await write("creds", creds);
    }
  };
};
