// O `react-native-worklets`, de que o Reanimated depende, procura o módulo nativo ao ser importado
// e quebra no Jest. O próprio pacote traz esta versão para testes: os worklets rodam na thread do
// JavaScript, e as animações do Reanimated avançam pelo relógio (falso) do Jest.
module.exports = jest.requireActual("react-native-worklets/src/mock");
