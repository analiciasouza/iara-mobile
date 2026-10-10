// O SecureStore é módulo nativo e não existe no Jest: todo teste recebe este cofre em memória.
// O pacote não publica um mock próprio, como fazem o AsyncStorage e o NetInfo.
const storedItems = new Map();

module.exports = {
	getItemAsync: jest.fn(async (key) => storedItems.get(key) ?? null),
	setItemAsync: jest.fn(async (key, value) => {
		storedItems.set(key, value);
	}),
	deleteItemAsync: jest.fn(async (key) => {
		storedItems.delete(key);
	}),
};
