const fs = require('fs');
try {
    fs.writeFileSync('test_node.txt', 'Node is working properly');
    console.log('File written successfully');
} catch (e) {
    console.error('Error writing file:', e);
}
