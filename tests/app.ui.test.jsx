import { beforeEach, afterEach, test, expect, vi } from "vitest";
import {
  render,
  screen,
  within,
  cleanup,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import App from "../src/App";
import models from "../server/modelData/models";

// UI contract fixtures only. The separate test:db suite uses a real mongod.
const people = models.userListModel();
const photos = people.flatMap((u) => models.photoOfUserModel(u._id));
const brief = (u) => ({
  _id: u._id,
  first_name: u.first_name,
  last_name: u.last_name,
});
const stats = people.map((u) => ({
  _id: u._id,
  photo_count: photos.filter((p) => p.user_id === u._id).length,
  comment_count: photos
    .flatMap((p) => p.comments || [])
    .filter((c) => c.user._id === u._id).length,
}));
const rey = "57231f1a30e4351f4e9f4bda";
function response(path) {
  if (path === "/user/list") return people.map(brief);
  if (path === "/user/stats") return stats;
  const id = path.split("/")[2];
  const user = people.find((u) => u._id === id);
  if (!user) return null;
  if (path.startsWith("/user/")) return user;
  if (path.startsWith("/photosOfUser/"))
    return photos
      .filter((p) => p.user_id === id)
      .map((p) => ({
        ...p,
        comments: (p.comments || []).map((c) => ({
          _id: c._id,
          comment: c.comment,
          date_time: c.date_time,
          user: brief(c.user),
        })),
      }));
  if (path.startsWith("/commentsOfUser/"))
    return {
      user: brief(user),
      comments: photos.flatMap((p) =>
        (p.comments || [])
          .filter((c) => c.user._id === id)
          .map((c) => ({
            _id: c._id,
            comment: c.comment,
            date_time: c.date_time,
            photo: { _id: p._id, user_id: p.user_id, file_name: p.file_name },
          })),
      ),
    };
  return null;
}
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path) => {
      const data =
        path === "/api/admin/session"
          ? brief(people[0])
          : response(path.slice(4));
      return {
        ok: data !== null,
        status: data !== null ? 200 : 400,
        json: async () =>
          data || { error: "User not found for the supplied ID." },
      };
    }),
  );
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function open(path) {
  window.history.replaceState({}, "", path);
  render(<App />);
}

test("sidebar counts have labels and lead to the correct user’s comment page and target photo", async () => {
  const user = userEvent.setup();
  open("/users");
  const sidebar = within(await screen.findByRole("complementary"));
  const comments = await sidebar.findByRole("link", {
    name: "Comments by Ellen Ripley",
  });
  await waitFor(() => expect(comments).toHaveTextContent("2"));
  await user.click(comments);
  const main = within(await screen.findByRole("main"));
  expect(
    await main.findByRole("heading", { name: "Comments by Ellen Ripley" }),
  ).toBeVisible();
  const links = await main.findAllByRole("link");
  expect(links).toHaveLength(2);
  const target = links.find((l) =>
    l.getAttribute("href").startsWith(`/photos/${rey}/`),
  );
  expect(target).toBeTruthy();
  const destination = target.getAttribute("href");
  await user.click(target);
  expect(
    await main.findByRole("heading", { name: "Photos of Rey Kenobi" }),
  ).toBeVisible();
  expect(window.location.pathname).toBe(destination);
  expect(main.getAllByRole("img")).toHaveLength(4);
  await user.click(
    screen.getByRole("checkbox", { name: "Enable Advanced Features" }),
  );
  expect(main.getAllByRole("img")).toHaveLength(1);
  expect(main.getByText("Photo 2 of 4")).toBeVisible();
});
test("minimal list data supports profile navigation and detailed fields load separately", async () => {
  const user = userEvent.setup();
  open("/users");
  const main = within(await screen.findByRole("main"));
  await user.click(
    await main.findByRole("link", { name: /Rey Kenobi View profile/ }),
  );
  expect(await main.findByText("Excited to be here!")).toBeVisible();
  expect(main.getByText("D'Qar")).toBeVisible();
});
test("single-photo boundaries and fresh deep links retain Lab 1 behavior", async () => {
  const user = userEvent.setup();
  open(`/photos/${rey}`);
  await screen.findByRole("heading", { name: "Photos of Rey Kenobi" });
  await user.click(
    screen.getByRole("checkbox", { name: "Enable Advanced Features" }),
  );
  expect(await screen.findByText("Photo 1 of 4")).toBeVisible();
  expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
  for (let i = 0; i < 3; i++)
    await user.click(screen.getByRole("button", { name: /Next/ }));
  expect(screen.getByRole("button", { name: /Next/ })).toBeDisabled();
  const bookmark = window.location.pathname;
  cleanup();
  open(bookmark);
  await screen.findByRole("heading", { name: "Photos of Rey Kenobi" });
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(screen.getAllByRole("img")).toHaveLength(4);
  await user.click(screen.getByRole("checkbox"));
  expect(screen.getByText("Photo 4 of 4")).toBeVisible();
});
test("invalid user and photo URLs show errors instead of crashing", async () => {
  open("/users/invalid");
  expect(await screen.findByRole("alert")).toHaveTextContent("User not found");
  cleanup();
  open(`/photos/${rey}/invalid`);
  expect(await screen.findByRole("alert")).toHaveTextContent("Photo not found");
});
test("HTML-like comment text is displayed literally", async () => {
  open("/photos/57231f1a30e4351f4e9f4bdc");
  const p = await screen.findByText(/If you see this text in/);
  expect(p.textContent).toContain("<b>boldface</b>");
  expect(p.querySelector("b")).toBeNull();
});

test("guest deep links redirect, failed password confirmation and registration", async () => {
  const user = userEvent.setup();
  fetch.mockImplementation(async (path) => ({
    ok: path === "/api/user",
    status: path === "/api/user" ? 200 : 401,
    json: async () =>
      path === "/api/user" ? { login_name: "manh" } : "Please Login",
  }));
  open("/photos/" + rey);
  expect(await screen.findByText("Please Login")).toBeVisible();
  expect(window.location.pathname).toBe("/login");
  expect(screen.queryByRole("complementary")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Create account" }));
  for (const [name, value] of Object.entries({
    login_name: "manh",
    first_name: "Duc",
    last_name: "Manh",
    password: "abc",
    confirm: "ab",
  })) {
    await user.type(
      document.querySelector('input[name="' + name + '"]'),
      value,
    );
  }
  const submit = screen.getByRole("button", { name: "Register Me" });
  await user.click(submit);
  expect(await screen.findByText("Passwords do not match.")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(1);
  await user.type(document.querySelector('input[name="confirm"]'), "c");
  await user.click(submit);
  expect(await screen.findByText(/Registration successful/)).toBeVisible();
  expect(document.querySelector('input[name="password"]')).toHaveValue("");
}, 15000);
