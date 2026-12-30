"use client";

import { FormEvent, useState } from "react";
import {
  AddCoffeeToCafePayload,
  apiRequest,
  Cafe,
  CafeCoffee,
  CafeCoffeePrice,
  Coffee,
  UpdateCoffeeInCafePayload,
  uploadCoffeeImage,
  User,
} from "@/lib/api";

export type EntityKind = "user" | "cafe" | "coffee";
type Entity = User | Cafe | Coffee;

export function ConfirmationDialog({
  title,
  description,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);

  async function confirm() {
    setConfirming(true);
    await onConfirm();
    setConfirming(false);
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !confirming) onClose();
      }}
    >
      <section
        className="dialog confirmation-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">CONFIRM DELETE</span>
            <h2 id="confirmation-title">{title}</h2>
            <p>{description}</p>
          </div>
        </div>
        <div className="dialog-footer">
          <button
            type="button"
            className="button quiet"
            onClick={onClose}
            disabled={confirming}
          >
            Cancel
          </button>
          <button
            type="button"
            className="button danger-button"
            onClick={() => void confirm()}
            disabled={confirming}
          >
            {confirming ? "Deleting…" : "Delete"}
          </button>
        </div>
      </section>
    </div>
  );
}

export function EditorDialog({
  kind,
  entry,
  onClose,
  onSaved,
  onError,
}: {
  kind: EntityKind;
  entry?: Entity;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
  onError: (error: unknown) => void;
}) {
  const isEditing = Boolean(entry);
  const [bulk, setBulk] = useState(false);
  const [name, setName] = useState(entry?.name ?? "");
  const [username, setUsername] = useState((entry as User | undefined)?.username ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [branches, setBranches] = useState(
    (entry as Cafe | undefined)?.branches ?? [],
  );
  const [branchDraft, setBranchDraft] = useState("");
  const [description, setDescription] = useState(
    (entry as Coffee | undefined)?.description ?? "",
  );
  const [milkBased, setMilkBased] = useState<Coffee["is_milk_based"]>(
    (entry as Coffee | undefined)?.is_milk_based ?? "no",
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [bulkRows, setBulkRows] = useState([
    {
      name: "",
      branches: "",
      description: "",
      milkBased: "no" as Coffee["is_milk_based"],
      imageFile: null as File | null,
    },
  ]);
  const [saving, setSaving] = useState(false);

  const title = isEditing
    ? `Edit ${kind}`
    : bulk
      ? `Add multiple ${kind}s`
      : `Add ${kind}`;
  const subtitle =
    kind === "user"
      ? "Create login credentials for a Coffee Ranker user."
      : kind === "cafe"
        ? "Add the cafe name and its current branches."
        : "Add a coffee to the shared catalog.";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      if (kind === "user") {
        if (isEditing) {
          const updatedUser = entry as User;
          const payload: { name: string; username: string; password?: string } = {
            name: name.trim(),
            username: username.trim(),
          };
          if (password) payload.password = password;

          await apiRequest<User>(`/admin/users/${updatedUser.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          });
          await onSaved("User account updated.");
          return;
        }

        await apiRequest<void>("/admin/users", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            username: username.trim(),
            password,
          }),
        });
        await onSaved("User account created.");
        return;
      }

      if (kind === "cafe") {
        const requestedBranches = addBranches(branches, parseList(branchDraft));
        if (requestedBranches.length === 0) {
          throw new Error("Add at least one cafe branch.");
        }

        if (isEditing) {
          const currentBranches = (entry as Cafe).branches;
          const removedBranches = currentBranches.filter(
            (branch) => !requestedBranches.includes(branch),
          );
          const addedBranches = requestedBranches.filter(
            (branch) => !currentBranches.includes(branch),
          );
          await apiRequest<Cafe>(`/admin/cafes/${(entry as Cafe).id}`, {
            method: "PATCH",
            body: JSON.stringify({
              name: name.trim(),
              branches: addedBranches,
              remove_branches: removedBranches,
            }),
          });
        } else if (bulk) {
          const payload = bulkRows
            .filter((row) => row.name.trim())
            .map((row) => ({
              name: row.name.trim(),
              branches: parseList(row.branches),
            }));
          await apiRequest<void>("/admin/cafes/bulk-create", {
            method: "POST",
            body: JSON.stringify({ cafes: payload }),
          });
        } else {
          await apiRequest<Cafe>("/admin/cafes", {
            method: "POST",
            body: JSON.stringify({ name: name.trim(), branches: requestedBranches }),
          });
        }
        await onSaved(
          isEditing ? "Cafe details updated." : bulk ? "Cafes added." : "Cafe added.",
        );
        return;
      }

      const uploadedImageId = imageFile
        ? await uploadCoffeeImage(imageFile)
        : undefined;
      if (isEditing) {
        const patch: Record<string, string | undefined> = {
          name: name.trim(),
          description: description.trim(),
          is_milk_based: milkBased,
        };
        if (uploadedImageId) patch.image_id = uploadedImageId;
        await apiRequest<Coffee>(`/admin/coffees/${(entry as Coffee).id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
      } else if (bulk) {
        const payload = await Promise.all(
          bulkRows
            .filter((row) => row.name.trim())
            .map(async (row) => ({
              name: row.name.trim(),
              description: row.description.trim(),
              is_milk_based: row.milkBased,
              image_id: row.imageFile
                ? await uploadCoffeeImage(row.imageFile)
                : null,
            })),
        );
        await apiRequest<void>("/admin/coffees/bulk-create", {
          method: "POST",
          body: JSON.stringify({ coffees: payload }),
        });
      } else {
        await apiRequest<void>("/admin/coffees/bulk-create", {
          method: "POST",
          body: JSON.stringify({
            coffees: [
              {
                name: name.trim(),
                description: description.trim(),
                is_milk_based: milkBased,
                image_id: uploadedImageId ?? null,
              },
            ],
          }),
        });
      }
      await onSaved(
        isEditing ? "Coffee details updated." : bulk ? "Coffees added." : "Coffee added.",
      );
    } catch (error) {
      onError(error);
    } finally {
      setSaving(false);
    }
  }

  function updateBulkRow(
    index: number,
    key: "name" | "branches" | "description" | "milkBased",
    value: string,
  ) {
    setBulkRows((rows) =>
      rows.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)),
    );
  }

  function addBulkRow() {
    if (bulkRows.length >= 10) return;
    setBulkRows((rows) => [
      ...rows,
      {
        name: "",
        branches: "",
        description: "",
        milkBased: "no",
        imageFile: null,
      },
    ]);
  }

  const allowBulk = !isEditing && kind !== "user";

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`dialog${bulk ? " bulk-entry-dialog" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">{isEditing ? "UPDATE RECORD" : "NEW RECORD"}</span>
            <h2 id="dialog-title">{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        {allowBulk && (
          <div className="mode-switch">
            <button
              className={!bulk ? "active" : ""}
              type="button"
              onClick={() => setBulk(false)}
            >
              Single entry
            </button>
            <button
              className={bulk ? "active" : ""}
              type="button"
              onClick={() => setBulk(true)}
            >
              Bulk entry
            </button>
          </div>
        )}
        <form className="dialog-form" onSubmit={handleSubmit}>
          {kind === "user" && (
            <>
              <label>
                Full name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </label>
              <div className="form-grid">
                <label>
                  Username
                  <input
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    required
                  />
                </label>
                <label>
                  {isEditing ? "New password (optional)" : "Password"}
                  <div className="password-field">
                    <input
                      className="password-input"
                      type={showPassword ? "text" : "password"}
                      minLength={8}
                      maxLength={32}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required={!isEditing}
                    />
                    <button
                      className="password-toggle"
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      title={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((isVisible) => !isVisible)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        {showPassword ? (
                          <>
                            <path d="M3 3l18 18" />
                            <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                            <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7a11.8 11.8 0 01-3.1 4.2" />
                            <path d="M6.2 6.2A12.7 12.7 0 002.5 12c1 2.5 4.5 7 9.5 7a9.9 9.9 0 004.1-.9" />
                          </>
                        ) : (
                          <>
                            <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                            <circle cx="12" cy="12" r="2.5" />
                          </>
                        )}
                      </svg>
                    </button>
                  </div>
                  <small>
                    {isEditing
                      ? "Leave blank to keep the current password."
                      : "Use 8 to 32 characters."}
                  </small>
                </label>
              </div>
            </>
          )}
          {kind === "cafe" &&
            (bulk ? (
              <div className="bulk-rows">
                {bulkRows.map((row, index) => (
                  <div className="bulk-row" key={index}>
                    <div className="bulk-row-title">
                      Cafe {index + 1}
                      <button
                        type="button"
                        disabled={bulkRows.length === 1}
                        onClick={() =>
                          setBulkRows((rows) =>
                            rows.filter((_, rowIndex) => rowIndex !== index),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                    <label>
                      Cafe name
                      <input
                        value={row.name}
                        onChange={(event) =>
                          updateBulkRow(index, "name", event.target.value)
                        }
                        required
                      />
                    </label>
                    <label>
                      Branches <span className="label-note">Separate with commas</span>
                      <input
                        value={row.branches}
                        onChange={(event) =>
                          updateBulkRow(index, "branches", event.target.value)
                        }
                        placeholder="Mirpur-2, Banani"
                        required
                      />
                    </label>
                  </div>
                ))}
                <button
                  className="add-row-button"
                  type="button"
                  onClick={addBulkRow}
                  disabled={bulkRows.length >= 10}
                >
                  ＋ Add another cafe <span>{bulkRows.length}/10</span>
                </button>
              </div>
            ) : (
              <>
                <label>
                  Cafe name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </label>
                <BranchEditor
                  branches={branches}
                  draft={branchDraft}
                  onDraftChange={setBranchDraft}
                  onAdd={() => {
                    setBranches((current) => addBranches(current, parseList(branchDraft)));
                    setBranchDraft("");
                  }}
                  onRemove={(branch) =>
                    setBranches((current) =>
                      current.filter((currentBranch) => currentBranch !== branch),
                    )
                  }
                />
              </>
            ))}
          {kind === "coffee" &&
            (bulk ? (
              <div className="bulk-rows">
                {bulkRows.map((row, index) => (
                  <div className="bulk-row" key={index}>
                    <div className="bulk-row-title">
                      Coffee {index + 1}
                      <button
                        type="button"
                        disabled={bulkRows.length === 1}
                        onClick={() =>
                          setBulkRows((rows) =>
                            rows.filter((_, rowIndex) => rowIndex !== index),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                    <label>
                      Coffee name
                      <input
                        value={row.name}
                        onChange={(event) =>
                          updateBulkRow(index, "name", event.target.value)
                        }
                        required
                      />
                    </label>
                    <label>
                      Description
                      <textarea
                        value={row.description}
                        onChange={(event) =>
                          updateBulkRow(index, "description", event.target.value)
                        }
                        required
                        rows={2}
                      />
                    </label>
                    <label>
                      Milk base
                      <select
                        value={row.milkBased}
                        onChange={(event) =>
                          updateBulkRow(index, "milkBased", event.target.value)
                        }
                      >
                        <option value="no">No milk</option>
                        <option value="yes">Milk based</option>
                        <option value="partially">Partially milk based</option>
                      </select>
                    </label>
                    <label>
                      Image
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(event) => {
                          const imageFile = event.target.files?.[0] ?? null;
                          setBulkRows((rows) =>
                            rows.map((currentRow, rowIndex) =>
                              rowIndex === index
                                ? { ...currentRow, imageFile }
                                : currentRow,
                            ),
                          );
                        }}
                      />
                      <small>PNG or JPEG. Optional.</small>
                    </label>
                  </div>
                ))}
                <button
                  className="add-row-button"
                  type="button"
                  onClick={addBulkRow}
                  disabled={bulkRows.length >= 10}
                >
                  ＋ Add another coffee <span>{bulkRows.length}/10</span>
                </button>
              </div>
            ) : (
              <>
                <label>
                  Coffee name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </label>
                <label>
                  Description
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    required
                    rows={3}
                  />
                </label>
                <div className="form-grid">
                  <label>
                    Milk base
                    <select
                      value={milkBased}
                      onChange={(event) =>
                        setMilkBased(event.target.value as Coffee["is_milk_based"])
                      }
                    >
                      <option value="no">No milk</option>
                      <option value="yes">Milk based</option>
                      <option value="partially">Partially milk based</option>
                    </select>
                  </label>
                  <label>
                    Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                    />
                    <small>
                      PNG or JPEG.{" "}
                      {isEditing ? "Leave empty to keep the current image." : ""}
                    </small>
                  </label>
                </div>
              </>
            ))}
          <div className="dialog-footer">
            <button type="button" className="button quiet" onClick={onClose}>
              Cancel
            </button>
            <button className="button primary" disabled={saving}>
              {saving
                ? "Saving…"
                : isEditing
                  ? "Save changes"
                  : bulk
                    ? `Create ${kind === "cafe" ? "cafes" : "coffees"}`
                    : `Create ${kind}`}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

type MenuPriceDraft = { size: string; value: string };
type MenuEntryDraft = {
  coffeeId: string;
  name: string;
  description: string;
  prices: MenuPriceDraft[];
};

function createMenuEntryDraft(): MenuEntryDraft {
  return { coffeeId: "", name: "", description: "", prices: [{ size: "", value: "" }] };
}

export function MenuDialog({
  cafe,
  menuItems,
  coffees,
  onClose,
  onAdd,
  onRemove,
  onUpdate,
  onError,
}: {
  cafe: Cafe;
  menuItems: CafeCoffee[];
  coffees: Coffee[];
  onClose: () => void;
  onAdd: (
    payload: AddCoffeeToCafePayload | AddCoffeeToCafePayload[],
    bulk: boolean,
  ) => Promise<void>;
  onRemove: (cafeCoffeeId: number) => Promise<void>;
  onUpdate: (
    cafeCoffeeId: number,
    payload: UpdateCoffeeInCafePayload,
  ) => Promise<void>;
  onError: (error: unknown) => void;
}) {
  const [bulk, setBulk] = useState(false);
  const [selectedCoffeeId, setSelectedCoffeeId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [prices, setPrices] = useState([{ size: "", value: "" }]);
  const [bulkEntries, setBulkEntries] = useState([createMenuEntryDraft()]);
  const [priceError, setPriceError] = useState("");
  const [editingMenuItem, setEditingMenuItem] = useState<CafeCoffee | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrices, setEditPrices] = useState([{ size: "", value: "" }]);
  const [editError, setEditError] = useState("");
  const [busy, setBusy] = useState(false);

  function updateBulkEntry(
    rowIndex: number,
    field: "coffeeId" | "name" | "description",
    value: string,
  ) {
    setBulkEntries((currentEntries) =>
      currentEntries.map((entry, index) =>
        index === rowIndex ? { ...entry, [field]: value } : entry,
      ),
    );
    setPriceError("");
  }

  function updateBulkPrice(
    rowIndex: number,
    priceIndex: number,
    field: "size" | "value",
    value: string,
  ) {
    setBulkEntries((currentEntries) =>
      currentEntries.map((entry, index) =>
        index === rowIndex
          ? {
              ...entry,
              prices: entry.prices.map((price, currentPriceIndex) =>
                currentPriceIndex === priceIndex ? { ...price, [field]: value } : price,
              ),
            }
          : entry,
      ),
    );
    setPriceError("");
  }

  async function addCoffee() {
    const draftEntries = bulk
      ? bulkEntries
      : [{ coffeeId: selectedCoffeeId, name, description, prices }];
    if (draftEntries.length > 10) {
      setPriceError("You can add up to 10 coffees at a time.");
      return;
    }
    const menuEntries: AddCoffeeToCafePayload[] = [];
    for (const [index, entry] of draftEntries.entries()) {
      if (!entry.coffeeId) {
        setPriceError(`Choose a coffee for entry ${index + 1}.`);
        return;
      }

      const parsedPrices: CafeCoffeePrice[] = [];
      for (const price of entry.prices) {
        const size = price.size.trim();
        const value = price.value.trim();
        if (!size && !value) continue;
        const numericValue = Number(value);
        if (!size || !value || !Number.isFinite(numericValue) || numericValue <= 0) {
          setPriceError(`Enter a size and positive price for entry ${index + 1}.`);
          return;
        }
        parsedPrices.push({ size, value: numericValue });
      }

      menuEntries.push({
        coffee_id: Number(entry.coffeeId),
        name: entry.name.trim() || undefined,
        description: entry.description.trim() || undefined,
        price: parsedPrices.length ? parsedPrices : undefined,
      });
    }

    setPriceError("");
    setBusy(true);
    try {
      await onAdd(bulk ? menuEntries : menuEntries[0], bulk);
      setSelectedCoffeeId("");
      setName("");
      setDescription("");
      setPrices([{ size: "", value: "" }]);
      setBulkEntries([createMenuEntryDraft()]);
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  }

  async function removeCoffee(cafeCoffeeId: number) {
    setBusy(true);
    try {
      await onRemove(cafeCoffeeId);
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  }

  function startEditingMenuCoffee(menuItem: CafeCoffee) {
    const savedPrices = Object.entries(menuItem.price ?? {}).map(([size, value]) => ({
      size,
      value: String(value),
    }));
    setEditingMenuItem(menuItem);
    setEditName(menuItem.name);
    setEditDescription(menuItem.description ?? "");
    setEditPrices(savedPrices.length ? savedPrices : [{ size: "", value: "" }]);
    setEditError("");
  }

  async function saveMenuCoffee(menuItem: CafeCoffee) {
    const updatedPrices: CafeCoffeePrice[] = [];
    for (const row of editPrices) {
      const size = row.size.trim();
      const value = row.value.trim();
      if (!size && !value) continue;
      if (!size || !value || !Number.isFinite(Number(value)) || Number(value) <= 0) {
        setEditError("Enter both a size and a price greater than zero.");
        return;
      }
      updatedPrices.push({ size, value: Number(value) });
    }

    setBusy(true);
    try {
      await onUpdate(menuItem.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        price: updatedPrices.length ? updatedPrices : undefined,
      });
      setEditingMenuItem(null);
      setEditError("");
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  }

  function renderBulkEntry(entry: MenuEntryDraft, rowIndex: number) {
    return (
      <article className="menu-bulk-entry" key={rowIndex}>
        <div className="bulk-row-title">
          Coffee {rowIndex + 1}
          <button
            type="button"
            onClick={() =>
              setBulkEntries((currentEntries) =>
                currentEntries.filter((_, index) => index !== rowIndex),
              )
            }
            disabled={bulkEntries.length === 1 || busy}
          >
            Remove
          </button>
        </div>
        <label>
          Catalog coffee
          <select
            value={entry.coffeeId}
            onChange={(event) =>
              updateBulkEntry(rowIndex, "coffeeId", event.target.value)
            }
            disabled={busy}
          >
            <option value="">Choose from catalog…</option>
            {coffees.map((coffee) => (
              <option key={coffee.id} value={coffee.id}>
                {coffee.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Cafe menu name <span className="label-note">Optional</span>
          <input
            value={entry.name}
            onChange={(event) =>
              updateBulkEntry(rowIndex, "name", event.target.value)
            }
            disabled={busy}
          />
        </label>
        <label>
          Cafe menu description <span className="label-note">Optional</span>
          <textarea
            value={entry.description}
            onChange={(event) =>
              updateBulkEntry(rowIndex, "description", event.target.value)
            }
            rows={2}
            disabled={busy}
          />
        </label>
        <div className="menu-prices">
          <div className="menu-prices-heading">
            <strong>Prices (optional)</strong>
            <button
              type="button"
              onClick={() =>
                setBulkEntries((currentEntries) =>
                  currentEntries.map((currentEntry, index) =>
                    index === rowIndex
                      ? {
                          ...currentEntry,
                          prices: [
                            ...currentEntry.prices,
                            { size: "", value: "" },
                          ],
                        }
                      : currentEntry,
                  ),
                )
              }
              disabled={busy}
            >
              + Add size
            </button>
          </div>
          {entry.prices.map((price, priceIndex) => (
            <div className="menu-price-row" key={priceIndex}>
              <input
                aria-label={`Coffee ${rowIndex + 1} price size ${priceIndex + 1}`}
                placeholder="Size (e.g. Regular)"
                value={price.size}
                onChange={(event) =>
                  updateBulkPrice(rowIndex, priceIndex, "size", event.target.value)
                }
                disabled={busy}
              />
              <input
                aria-label={`Coffee ${rowIndex + 1} price ${priceIndex + 1}`}
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Price"
                value={price.value}
                onChange={(event) =>
                  updateBulkPrice(rowIndex, priceIndex, "value", event.target.value)
                }
                disabled={busy}
              />
              {entry.prices.length > 1 && (
                <button
                  type="button"
                  className="menu-price-remove"
                  onClick={() =>
                    setBulkEntries((currentEntries) =>
                      currentEntries.map((currentEntry, index) =>
                        index === rowIndex
                          ? {
                              ...currentEntry,
                              prices: currentEntry.prices.filter(
                                (_, currentPriceIndex) =>
                                  currentPriceIndex !== priceIndex,
                              ),
                            }
                          : currentEntry,
                      ),
                    )
                  }
                  disabled={busy}
                >
                  Remove size
                </button>
              )}
            </div>
          ))}
        </div>
      </article>
    );
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`dialog menu-dialog${bulk ? " bulk-menu-dialog" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">CAFE MENU</span>
            <h2 id="menu-title">{cafe.name}</h2>
            <p>Manage which coffees are available at this cafe.</p>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        <div className="mode-switch" role="group" aria-label="Menu entry mode">
          <button
            type="button"
            className={!bulk ? "active" : ""}
            onClick={() => setBulk(false)}
          >
            Single entry
          </button>
          <button
            type="button"
            className={bulk ? "active" : ""}
            onClick={() => setBulk(true)}
          >
            Bulk entry
          </button>
        </div>
        <div className="menu-add">
          <div hidden={bulk}>
          <label htmlFor="coffee-select">Add a coffee</label>
          <div className="menu-add-controls">
            <select
              id="coffee-select"
              value={selectedCoffeeId}
              onChange={(event) => {
                setSelectedCoffeeId(event.target.value);
                setPriceError("");
              }}
            >
              <option value="" disabled>Choose from catalog…</option>
              {coffees.map((coffee) => (
                <option key={coffee.id} value={coffee.id}>
                  {coffee.name}
                </option>
              ))}
            </select>
            <button
              className="button primary"
              onClick={() => void addCoffee()}
              disabled={!selectedCoffeeId || busy}
            >
              Add coffee
            </button>
          </div>
          <label>
            Cafe menu name <span className="label-note">Optional</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={busy}
            />
          </label>
          <label>
            Cafe menu description <span className="label-note">Optional</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              disabled={busy}
            />
          </label>
          <div className="menu-prices">
            <div className="menu-prices-heading">
              <strong>Prices (optional)</strong>
              <button
                type="button"
                onClick={() => setPrices((current) => [...current, { size: "", value: "" }])}
                disabled={busy}
              >
                + Add size
              </button>
            </div>
            {prices.map((price, index) => (
              <div className="menu-price-row" key={index}>
                <input
                  aria-label={`Price size ${index + 1}`}
                  placeholder="Size (e.g. Regular)"
                  value={price.size}
                  onChange={(event) => {
                    const size = event.target.value;
                    setPrices((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, size } : row,
                      ),
                    );
                    setPriceError("");
                  }}
                  disabled={busy}
                />
                <input
                  aria-label={`Price for size ${index + 1}`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Price"
                  value={price.value}
                  onChange={(event) => {
                    const value = event.target.value;
                    setPrices((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, value } : row,
                      ),
                    );
                    setPriceError("");
                  }}
                  disabled={busy}
                />
                {prices.length > 1 && (
                  <button
                    type="button"
                    className="menu-price-remove"
                    aria-label={`Remove price size ${index + 1}`}
                    onClick={() =>
                      setPrices((current) => current.filter((_, rowIndex) => rowIndex !== index))
                    }
                    disabled={busy}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            {priceError && <p className="menu-price-error">{priceError}</p>}
          </div>
          </div>
          {bulk && (
            <div className="menu-bulk-form">
              <div className="menu-bulk-entries">
                {bulkEntries.map(renderBulkEntry)}
              </div>
              <button
                type="button"
                className="add-row-button menu-add-row-button"
                onClick={() =>
                  setBulkEntries((currentEntries) => [
                    ...currentEntries,
                    createMenuEntryDraft(),
                  ])
                }
                disabled={bulkEntries.length >= 10 || busy}
              >
                + Add another coffee <span>{bulkEntries.length}/10</span>
              </button>
              {priceError && <p className="menu-price-error">{priceError}</p>}
              <button
                type="button"
                className="button primary menu-bulk-submit"
                onClick={() => void addCoffee()}
                disabled={busy || coffees.length === 0}
              >
                {busy ? "Adding…" : `Add ${bulkEntries.length} coffees`}
              </button>
            </div>
          )}
        </div>
        <div className="menu-list-heading">
          <strong>Current menu</strong>
          <span>{menuItems.length} items</span>
        </div>
        <div className="menu-list">
          {menuItems.map((item) => (
            <div className="menu-item" key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <small>
                  {item.description || item.coffee.description || "No description"}
                </small>
                <small>
                  {item.price && Object.keys(item.price).length > 0
                    ? Object.entries(item.price)
                        .map(([size, value]) => `${size}: ${value}`)
                        .join(" · ")
                    : "Price not set"}
                </small>
              </div>
              <div className="menu-item-actions">
                <button
                  type="button"
                  className="menu-icon-action"
                  aria-label={`Edit ${item.name}`}
                  title="Edit menu details"
                  disabled={busy}
                  onClick={() => startEditingMenuCoffee(item)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="menu-icon-action danger"
                  aria-label={`Remove ${item.name} from cafe`}
                  title="Remove from cafe"
                  disabled={busy}
                  onClick={() => void removeCoffee(item.id)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 7h16" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M5 7l1 14h12l1-14M9 7V4h6v3" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
          {menuItems.length === 0 && (
            <div className="empty-inline">No coffees on this menu yet.</div>
          )}
        </div>
        {editingMenuItem && (
          <div
            className="modal-backdrop menu-edit-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !busy) {
                setEditingMenuItem(null);
              }
            }}
          >
            <section
              className="dialog menu-edit-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="menu-edit-title"
            >
              <div className="dialog-heading">
                <div>
                  <span className="eyebrow">CAFE MENU</span>
                  <h2 id="menu-edit-title">Edit {editingMenuItem.name}</h2>
                  <p>Update the cafe specific description and prices.</p>
                </div>
              </div>
              <div className="menu-edit-form">
                <label>
                  Cafe menu name
                  <input
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    required
                    disabled={busy}
                  />
                </label>
                <label>
                  Cafe menu description
                  <textarea
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    rows={3}
                    disabled={busy}
                  />
                </label>
                <div className="menu-prices">
                  <div className="menu-prices-heading">
                    <strong>Prices</strong>
                    <button
                      type="button"
                      onClick={() =>
                        setEditPrices((current) => [
                          ...current,
                          { size: "", value: "" },
                        ])
                      }
                      disabled={busy}
                    >
                      + Add size
                    </button>
                  </div>
                  {editPrices.map((price, index) => (
                    <div className="menu-price-row" key={index}>
                      <input
                        aria-label={`Edit price size ${index + 1}`}
                        placeholder="Size (e.g. Regular)"
                        value={price.size}
                        onChange={(event) => {
                          const size = event.target.value;
                          setEditPrices((current) =>
                            current.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, size } : row,
                            ),
                          );
                          setEditError("");
                        }}
                        disabled={busy}
                      />
                      <input
                        aria-label={`Edit price for size ${index + 1}`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Price"
                        value={price.value}
                        onChange={(event) => {
                          const value = event.target.value;
                          setEditPrices((current) =>
                            current.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, value } : row,
                            ),
                          );
                          setEditError("");
                        }}
                        disabled={busy}
                      />
                    </div>
                  ))}
                  {editError && <p className="menu-price-error">{editError}</p>}
                </div>
                <div className="dialog-footer">
                  <button
                    type="button"
                    className="button quiet"
                    onClick={() => {
                      setEditingMenuItem(null);
                    }}
                    disabled={busy}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => void saveMenuCoffee(editingMenuItem)}
                    disabled={busy}
                  >
                    {busy ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

function BranchEditor({
  branches,
  draft,
  onDraftChange,
  onAdd,
  onRemove,
}: {
  branches: string[];
  draft: string;
  onDraftChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (branch: string) => void;
}) {
  return (
    <div className="branch-editor">
      <span className="branch-editor-label">Branches</span>
      <div className="branch-editor-box">
        {branches.map((branch) => (
          <span className="branch-editor-chip" key={branch}>
            {branch}
            <button
              type="button"
              aria-label={`Remove ${branch}`}
              onClick={() => onRemove(branch)}
            >
              ×
            </button>
          </span>
        ))}
        <div className="branch-editor-entry">
          <input
            aria-label="New branch name"
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onAdd();
              }
            }}
            placeholder="Type a branch name"
          />
          <button type="button" className="button quiet" onClick={onAdd}>
            Add branch
          </button>
        </div>
      </div>
      <small className="branch-editor-hint">
        {branches.length} {branches.length === 1 ? "branch" : "branches"}. Press Enter or
        choose Add branch; separate several names with commas.
      </small>
    </div>
  );
}

function addBranches(currentBranches: string[], incomingBranches: string[]) {
  const existingNames = new Set(
    currentBranches.map((branch) => branch.trim().toLowerCase()),
  );
  const uniqueIncomingBranches = incomingBranches
    .map((branch) => branch.trim())
    .filter((branch) => {
      const normalizedName = branch.toLowerCase();
      if (!normalizedName || existingNames.has(normalizedName)) return false;
      existingNames.add(normalizedName);
      return true;
    });

  return [...currentBranches, ...uniqueIncomingBranches];
}

function parseList(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}
