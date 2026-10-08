// O NetInfo é módulo nativo e não existe no Jest: todo teste recebe o mock do próprio pacote.
module.exports = require("@react-native-community/netinfo/jest/netinfo-mock");
