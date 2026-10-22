// O `expo-device` é módulo nativo e não existe no Jest. Por padrão o teste roda como num aparelho
// físico; o teste que precisa de simulador troca a propriedade com `jest.replaceProperty`.
// `__esModule` faz o `import * as Device` receber este mesmo objeto, e não uma cópia: é o que deixa
// a troca chegar ao código do app.
module.exports = {
	__esModule: true,
	isDevice: true,
};
