// jest.setup.ts
// Skupne nastavitve za vse teste.

// Ikone v testih nadomestimo s preprosto komponento (hitrejše, brez nalaganja pisav).
jest.mock("@expo/vector-icons", () => {
  const { Text } = jest.requireActual("react-native");
  const Icon = ({ name }: { name: string }) => <Text>{name}</Text>;
  return { Ionicons: Icon };
});

// Varno območje zaslona – v testih fiksne vrednosti.
jest.mock("react-native-safe-area-context", () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: unknown }) => children,
    useSafeAreaInsets: () => inset,
  };
});

// Navigacija – zasloni kličejo router.push, v testih to samo zabeležimo.
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));
