 
const oracledb = require('oracledb');

// Database configuration - 
const dbConfig = {
  user: 'c##productivity',
  password: '12345',
  connectString: 'localhost:1521/xe' // e.g., 'localhost/orcl'
};

async function initialize() {
  try {
    await oracledb.createPool(dbConfig);
    console.log('Database pool created.');
  } catch (err) {
    console.error('Error creating database pool:', err);
    process.exit(1);
  }
}

async function close() {
  try {
    await oracledb.getPool().close(10);
    console.log('Database pool closed.');
  } catch (err) {
    console.error('Error closing database pool:', err);
  }
}

async function simpleExecute(statement, binds = [], opts = {}) {
  let connection;
  let result = [];

  opts.outFormat = oracledb.OUT_FORMAT_OBJECT;
  opts.autoCommit = true;

  try {
    connection = await oracledb.getConnection();
    result = await connection.execute(statement, binds, opts);
  } catch (err) {
    console.error('Error executing query:', err);
    throw err;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing connection:', err);
      }
    }
  }

  return result;
}

module.exports = {
  initialize,
  close,
  simpleExecute
};
