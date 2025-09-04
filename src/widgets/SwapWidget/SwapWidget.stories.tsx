import type { Meta, StoryObj } from "@storybook/react";
import SwapWidget from "./index";
import { TokensProvider } from "@/context/TokenContext";
import { SolanaConnectionProvider } from "@/context/SolanaConnectionProvider";

const meta: Meta<typeof SwapWidget> = {
  title: "Widgets/SwapWidget",
  component: () => (
    <SolanaConnectionProvider>
      <TokensProvider>
        <SwapWidget />
      </TokensProvider>
    </SolanaConnectionProvider>
  ),
  parameters: {
    layout: "centered",
  },
};
export default meta;

type Story = StoryObj<typeof SwapWidget>;

export const Default: Story = {};
