import type { Meta, StoryObj } from "@storybook/react";
import SwapWidget from "./index";
import { TokensProvider } from "@/context/TokenContext";

const meta: Meta<typeof SwapWidget> = {
  title: "Widgets/SwapWidget",
  component: () => (
    <TokensProvider>
      <SwapWidget />
    </TokensProvider>
  ),
  parameters: {
    layout: "centered",
  },
};
export default meta;

type Story = StoryObj<typeof SwapWidget>;

export const Default: Story = {};
