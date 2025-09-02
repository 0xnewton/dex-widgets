import type { Meta, StoryObj } from "@storybook/react";
import TokenPicker from "./index";
import { TokensProvider } from "@/context/TokenContext";

const meta: Meta<typeof TokenPicker> = {
  title: "Widgets/TokenPicker",
  component: () => (
    <TokensProvider>
      <TokenPicker onSelect={console.log} />
    </TokensProvider>
  ),
  parameters: {
    layout: "centered",
  },
};
export default meta;

type Story = StoryObj<typeof TokenPicker>;

export const Default: Story = {};
