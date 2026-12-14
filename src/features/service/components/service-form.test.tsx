import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ServiceForm } from "./service-form";

const navigate = vi.fn();
const invalidate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  useRouter: () => ({ invalidate }),
}));

beforeEach(() => {
  navigate.mockReset();
  invalidate.mockReset();
});

describe("ServiceForm", () => {
  it("rejects a name that is too short", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();
    render(<ServiceForm handleSubmit={handleSubmit} />);

    await user.type(screen.getByPlaceholderText("Ex: Oil Change"), "A");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("submits the service with the price converted to cents", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();
    render(<ServiceForm handleSubmit={handleSubmit} />);

    await user.type(screen.getByPlaceholderText("Ex: Oil Change"), "Oil Change");
    const price = screen.getAllByRole("textbox").find((i) => i !== screen.getByPlaceholderText("Ex: Oil Change"))!;
    await user.clear(price);
    await user.type(price, "12.50");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(handleSubmit).toHaveBeenCalledTimes(1));
    expect(handleSubmit).toHaveBeenCalledWith({ id: "", name: "Oil Change", price: 1250, active: true });
    expect(navigate).toHaveBeenCalledWith({ to: "/services", replace: true });
  });

  it("pre-fills an existing service for editing", () => {
    render(
      <ServiceForm
        handleSubmit={vi.fn()}
        data={{ id: "s-1", name: "Brake Check", price: 800, active: false }}
      />,
    );

    expect(screen.getByPlaceholderText("Ex: Oil Change")).toHaveValue("Brake Check");
    expect(screen.getByRole("switch")).not.toBeChecked();
  });
});
