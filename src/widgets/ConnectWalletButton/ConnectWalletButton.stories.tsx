import type { Meta, StoryObj } from "@storybook/react";
import ConnectWalletButton from "./index";

const meta: Meta<typeof ConnectWalletButton> = {
  title: "Widgets/ConnectWalletButton",
  component: ConnectWalletButton,
  parameters: {
    layout: "centered",
  },
};
export default meta;

type Story = StoryObj<typeof ConnectWalletButton>;

export const Default: Story = {};
