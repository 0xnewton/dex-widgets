import type { Meta, StoryObj } from "@storybook/react";
import AuthButton from "./index";
import { AuthProvider } from "@/context/BridgeAuthContext";

const meta: Meta<typeof AuthButton> = {
  title: "Widgets/AuthButton",
  component: AuthButton,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <AuthProvider>
        <Story />
      </AuthProvider>
    ),
  ],
};
export default meta;

export const Default: StoryObj<typeof AuthButton> = {};
