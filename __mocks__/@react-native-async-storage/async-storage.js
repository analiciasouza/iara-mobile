// O AsyncStorage é módulo nativo e não existe no Jest: todo teste recebe o mock em memória do próprio pacote.
module.exports = require("@react-native-async-storage/async-storage/jest/async-storage-mock");
