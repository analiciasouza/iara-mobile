// O `expo-image` desenha por uma view nativa, que no Jest não mostra a fonte nem dispara erro
// de carregamento. Este mock entrega uma `View` com as mesmas props (`source`, `onError` e as
// de acessibilidade), para o teste ler o que a tela pediu e simular a falha da imagem.
const React = require("react");
const { View } = require("react-native");

const MOCK_IMAGE_TEST_ID = "expo-image";

function Image(props) {
	return React.createElement(View, { testID: MOCK_IMAGE_TEST_ID, ...props });
}

module.exports = { Image, MOCK_IMAGE_TEST_ID };
