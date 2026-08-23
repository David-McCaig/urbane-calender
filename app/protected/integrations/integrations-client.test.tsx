import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/lightspeed/auth-button", () => ({
  default: vi.fn(() => null),
}));
vi.mock("@/components/lightspeed/lightspeed-logout-button", () => ({
  LightspeedLogoutButton: vi.fn(() => null),
}));

import { IntegrationsClient } from "@/app/protected/integrations/integrations-client";

describe("IntegrationsClient", () => {
  it("shows feedback after a Lightspeed OAuth failure", () => {
    render(
      <IntegrationsClient
        connected={false}
        accountName={null}
        accountError={false}
        currentRole="owner"
        oauthError
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Lightspeed didn't connect",
    );
  });
});
