"use client";

import { FormEvent, PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MerchantLayout } from "@/components/MerchantLayout";
import {
  BranchPayload,
  IntakeReference,
  MerchantApiError,
  MerchantBranch,
  MerchantProfile,
  MerchantStore,
  ar,
  merchantApi,
  resolveImageUrl,
} from "@/lib/api";
import { clearMerchantSession, loadMerchantSession } from "@/lib/session";
import { loadGoogleMaps } from "@/lib/google-maps-loader";

const emptyBranchForm = {
  id: "",
  name: "",
  cityId: "",
  areaId: "",
  address: "",
  phone: "",
  whatsapp: "",
  latitude: null as number | null,
  longitude: null as number | null,
};

type BranchForm = typeof emptyBranchForm;
type BranchFilter = "all" | "active" | "inactive";
type CropDraft = { file: File; url: string; purpose: "store_logo" | "store_cover"; width: number; height: number; zoom: number; panX: number; panY: number };
type MapCoordinates = { lat: number; lng: number };
type GoogleLatLng = { lat: () => number; lng: () => number };
type GoogleMapMouseEvent = { latLng?: GoogleLatLng | null };
type GoogleMapsEventTarget = { addListener: (eventName: string, handler: (event: GoogleMapMouseEvent) => void) => unknown };
type GoogleMapInstance = GoogleMapsEventTarget & { setCenter: (center: MapCoordinates) => void; setZoom: (zoom: number) => void };
type GoogleMarkerInstance = GoogleMapsEventTarget & { setPosition: (position: MapCoordinates) => void };
type GooglePlace = { geometry?: { location?: GoogleLatLng | null } | null };
type GooglePlacesAutocomplete = { addListener: (eventName: "place_changed", handler: () => void) => unknown; getPlace: () => GooglePlace };
type GooglePlacesApi = { Autocomplete?: new (input: HTMLInputElement, options: { fields: string[] }) => GooglePlacesAutocomplete };
type GoogleMapsApi = {
  Map?: new (node: HTMLElement, options: object) => GoogleMapInstance;
  Marker?: new (options: { position: MapCoordinates; map: GoogleMapInstance; draggable: boolean }) => GoogleMarkerInstance;
  places?: GooglePlacesApi;
};

const tripoliCoordinates: MapCoordinates = { lat: 32.8872, lng: 13.1913 };

export default function StoreProfilePage() {
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [store, setStore] = useState<MerchantStore | null>(null);
  const [storeForm, setStoreForm] = useState({ nameAr: "", description: "", address: "", phone: "", whatsapp: "", openingHours: "" });
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [storeErrors, setStoreErrors] = useState({ phone: "", whatsapp: "" });
  const [storeFeedback, setStoreFeedback] = useState({ success: "", error: "", sessionExpired: false });
  const [storeImageErrors, setStoreImageErrors] = useState({ logo: "", cover: "" });
  const [uploadingStoreImage, setUploadingStoreImage] = useState<"logo" | "cover" | null>(null);
  const [removingStoreImage, setRemovingStoreImage] = useState<"logo" | "cover" | null>(null);
  const [previews, setPreviews] = useState({ logo: "", cover: "" });
  const [cropDraft, setCropDraft] = useState<CropDraft | null>(null);
  const [mediaFeedback, setMediaFeedback] = useState({ logo: "", cover: "" });
  const [mediaErrors, setMediaErrors] = useState({ logo: "", cover: "" });
  const cropEditorRef = useRef<HTMLDivElement | null>(null);
  const cropDragRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [branches, setBranches] = useState<MerchantBranch[]>([]);
  const [references, setReferences] = useState<IntakeReference>({
    categories: [],
    cities: [],
    areas: [],
  });
  const [form, setForm] = useState<BranchForm>(emptyBranchForm);
  const [branchFilter, setBranchFilter] = useState<BranchFilter>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [branchFormError, setBranchFormError] = useState("");
  const [branchFieldErrors, setBranchFieldErrors] = useState({ phone: "", whatsapp: "" });
  const [branchSessionExpired, setBranchSessionExpired] = useState(false);
  const [mapsLoaderState, setMapsLoaderState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const mapsPrototypeRef = useRef<HTMLDivElement | null>(null);
  const mapsInstanceRef = useRef<GoogleMapInstance | null>(null);
  const mapsMarkerRef = useRef<GoogleMarkerInstance | null>(null);
  const placesSearchRef = useRef<HTMLInputElement | null>(null);
  const editingFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  const cityAreas = useMemo(
    () => references.areas.filter((area) => form.cityId && area.cityId === form.cityId),
    [form.cityId, references.areas],
  );
  const cityHasAreaOptions = Boolean(form.cityId && cityAreas.length > 0);
  const phoneError = branchPhoneError(form.phone);
  const whatsappError = branchPhoneError(form.whatsapp);
  const categoryName = references.categories.find((category) => category.id === store?.categoryId)?.nameAr || "غير متوفر";
  const isOwner = profile?.role === "merchant_owner" || profile?.storeRole === "owner";
  const canEditStore = isOwner && isEditingStore;
  const orderedBranches = useMemo(() => sortBranchesForDisplay(branches), [branches]);
  const branchCounts = useMemo(
    () => ({
      all: orderedBranches.length,
      active: orderedBranches.filter((branch) => branch.status === "active").length,
      inactive: orderedBranches.filter((branch) => branch.status !== "active").length,
    }),
    [orderedBranches],
  );
  const visibleBranches = useMemo(() => {
    if (branchFilter === "all") return orderedBranches;
    return orderedBranches.filter((branch) =>
      branchFilter === "active" ? branch.status === "active" : branch.status !== "active",
    );
  }, [branchFilter, orderedBranches]);
  const profileChecklist = useMemo(
    () => buildProfileChecklist(store, branches),
    [branches, store],
  );

  useEffect(() => {
    if (!form.id || !editingFormRef.current) return;
    editingFormRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    const firstField = editingFormRef.current.querySelector("input, select, textarea");
    if (firstField instanceof HTMLElement) {
      firstField.focus({ preventScroll: true });
    }
  }, [form.id]);

  useEffect(() => () => {
    for (const preview of Object.values(previews)) if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, []);

  useEffect(() => {
    if (!cropDraft || !cropEditorRef.current) return;
    cropEditorRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    cropEditorRef.current.focus({ preventScroll: true });
  }, [cropDraft]);

  useEffect(() => {
    mapsInstanceRef.current = null;
    mapsMarkerRef.current = null;
  }, [form.id]);

  useEffect(() => {
    if (mapsLoaderState !== "ready" || !mapsPrototypeRef.current || mapsInstanceRef.current) return;
    const maps = window.google?.maps as GoogleMapsApi | undefined;
    if (!maps?.Map) return;
    const coordinates = branchMapCoordinates(form.latitude, form.longitude);
    const map = new maps.Map(mapsPrototypeRef.current, {
      center: coordinates ?? tripoliCoordinates,
      zoom: coordinates ? 15 : 12,
      gestureHandling: "greedy",
    });
    mapsInstanceRef.current = map;

    const updateCoordinates = (selectedCoordinates: MapCoordinates) => {
      setForm((current) => ({
        ...current,
        latitude: selectedCoordinates.lat,
        longitude: selectedCoordinates.lng,
      }));
      mapsMarkerRef.current?.setPosition(selectedCoordinates);
    };

    const createMarker = (position: MapCoordinates) => {
      if (!maps.Marker) return;
      const marker = new maps.Marker({ position, map, draggable: true });
      marker.addListener("dragend", (event) => {
        const selectedCoordinates = mapCoordinatesFromLatLng(event.latLng);
        if (selectedCoordinates) updateCoordinates(selectedCoordinates);
      });
      mapsMarkerRef.current = marker;
    };

    if (coordinates) createMarker(coordinates);
    map.addListener("click", (event) => {
      const selectedCoordinates = mapCoordinatesFromLatLng(event.latLng);
      if (!selectedCoordinates) return;
      if (mapsMarkerRef.current) {
        updateCoordinates(selectedCoordinates);
        return;
      }
      createMarker(selectedCoordinates);
      updateCoordinates(selectedCoordinates);
    });

    if (placesSearchRef.current && maps.places?.Autocomplete) {
      const autocomplete = new maps.places.Autocomplete(placesSearchRef.current, {
        fields: ["geometry", "name", "formatted_address"],
      });
      autocomplete.addListener("place_changed", () => {
        const selectedCoordinates = mapCoordinatesFromLatLng(
          autocomplete.getPlace().geometry?.location,
        );
        if (!selectedCoordinates) return;
        map.setCenter(selectedCoordinates);
        map.setZoom(16);
        if (!mapsMarkerRef.current) createMarker(selectedCoordinates);
        updateCoordinates(selectedCoordinates);
      });
    }
  }, [form.id, form.latitude, form.longitude, mapsLoaderState]);

  function clearStorePreviews() {
    setPreviews((current) => {
      for (const preview of Object.values(current)) {
        if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
      }
      return { logo: "", cover: "" };
    });
  }

  function openCropEditor(file: File | undefined, purpose: "store_logo" | "store_cover") {
    if (!file || !isOwner || uploadingStoreImage || removingStoreImage) return;
    const key = purpose === "store_logo" ? "logo" : "cover";
    setMediaFeedback((current) => ({ ...current, [key]: "" }));
    setMediaErrors((current) => ({ ...current, [key]: "" }));
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setStoreImageErrors((current) => ({ ...current, [key]: "اختر صورة JPG أو PNG أو WebP لا تتجاوز 3 MB." }));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setCropDraft({ file, url, purpose, width: image.naturalWidth, height: image.naturalHeight, zoom: 1, panX: 0, panY: 0 });
    image.onerror = () => { URL.revokeObjectURL(url); setStoreImageErrors((current) => ({ ...current, [key]: "تعذر قراءة الصورة. اختر ملفاً صالحاً." })); };
    image.src = url;
  }

  function cancelCropEditor() {
    cropDragRef.current = null;
    setIsDraggingCrop(false);
    if (cropDraft) URL.revokeObjectURL(cropDraft.url);
    setCropDraft(null);
  }

  function clampPan(value: number) {
    return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
  }

  function startCropDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!cropDraft || event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    cropDragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    setIsDraggingCrop(true);
  }

  function moveCropDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = cropDragRef.current;
    if (!cropDraft || !drag || drag.pointerId !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const deltaX = (event.clientX - drag.x) / bounds.width;
    const deltaY = (event.clientY - drag.y) / bounds.height;
    drag.x = event.clientX;
    drag.y = event.clientY;
    setCropDraft((current) => current ? { ...current, panX: clampPan(current.panX - deltaX * 2), panY: clampPan(current.panY - deltaY * 2) } : current);
  }

  function endCropDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (cropDragRef.current?.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    cropDragRef.current = null;
    setIsDraggingCrop(false);
  }

  function normalizedCrop(draft: CropDraft) {
    const ratio = draft.purpose === "store_logo" ? 1 : 2;
    const sourceRatio = draft.width / draft.height;
    const baseWidth = sourceRatio > ratio ? ratio / sourceRatio : 1;
    const baseHeight = sourceRatio > ratio ? 1 : sourceRatio / ratio;
    const width = baseWidth / draft.zoom;
    const height = baseHeight / draft.zoom;
    return {
      width,
      height,
      x: Math.max(0, Math.min(1 - width, (1 - width) / 2 + draft.panX * (1 - width) / 2)),
      y: Math.max(0, Math.min(1 - height, (1 - height) / 2 + draft.panY * (1 - height) / 2)),
    };
  }

  function cropEditor(purpose: "store_logo" | "store_cover") {
    if (!cropDraft || cropDraft.purpose !== purpose) return null;
    const key = purpose === "store_logo" ? "logo" : "cover";
    return <div className="card" dir="rtl" ref={cropEditorRef} tabIndex={-1} style={{ width: "100%", maxWidth: purpose === "store_logo" ? 620 : 900, margin: "18px auto 0" }}>
      <h3>{purpose === "store_logo" ? "قص شعار المتجر" : "قص صورة الغلاف"}</h3>
      <p className="helper">سيتم حفظ الصورة ونشرها مباشرة بعد الاعتماد.</p>
      <div onPointerDown={startCropDrag} onPointerMove={moveCropDrag} onPointerUp={endCropDrag} onPointerCancel={endCropDrag} onDragStart={(event) => event.preventDefault()} style={{ position: "relative", width: "100%", maxWidth: purpose === "store_logo" ? 280 : 520, aspectRatio: purpose === "store_logo" ? "1" : "2", overflow: "hidden", borderRadius: purpose === "store_logo" ? "50%" : 14, margin: "16px auto", backgroundColor: "#e8eefb", backgroundImage: `url(${cropDraft.url})`, backgroundSize: `${100 / normalizedCrop(cropDraft).width}% ${100 / normalizedCrop(cropDraft).height}%`, backgroundPosition: `${normalizedCrop(cropDraft).x / Math.max(0.0001, 1 - normalizedCrop(cropDraft).width) * 100}% ${normalizedCrop(cropDraft).y / Math.max(0.0001, 1 - normalizedCrop(cropDraft).height) * 100}%`, backgroundRepeat: "no-repeat", touchAction: "none", cursor: isDraggingCrop ? "grabbing" : "grab" }}>
        <span aria-hidden="true" style={{ position: "absolute", inset: "0 auto 0 50%", width: 1, pointerEvents: "none", background: Math.abs(cropDraft.panX) <= .025 ? "#e11d48" : "rgba(255,255,255,.58)", boxShadow: "0 0 2px rgba(0,0,0,.65)", opacity: isDraggingCrop ? .95 : .72 }} />
        <span aria-hidden="true" style={{ position: "absolute", inset: "50% 0 auto 0", height: 1, pointerEvents: "none", background: Math.abs(cropDraft.panY) <= .025 ? "#e11d48" : "rgba(255,255,255,.58)", boxShadow: "0 0 2px rgba(0,0,0,.65)", opacity: isDraggingCrop ? .95 : .72 }} />
        {Math.abs(cropDraft.panX) <= .025 && Math.abs(cropDraft.panY) <= .025 ? <span aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", width: 7, height: 7, marginLeft: -3.5, marginTop: -3.5, borderRadius: "50%", pointerEvents: "none", background: "#e11d48", boxShadow: "0 0 3px rgba(0,0,0,.65)" }} /> : null}
      </div>
      <label className="field"><span>التكبير</span><input type="range" min="1" max="3" step="0.05" value={cropDraft.zoom} onChange={(event) => setCropDraft({ ...cropDraft, zoom: Number(event.target.value) })} /></label>
      <label className="field"><span>تحريك أفقي</span><input type="range" min="-1" max="1" step="0.05" value={cropDraft.panX} onChange={(event) => setCropDraft({ ...cropDraft, panX: Number(event.target.value) })} /></label>
      <label className="field"><span>تحريك رأسي</span><input type="range" min="-1" max="1" step="0.05" value={cropDraft.panY} onChange={(event) => setCropDraft({ ...cropDraft, panY: Number(event.target.value) })} /></label>
      {mediaErrors[key] ? <p className="error-message" role="alert">{mediaErrors[key]}</p> : null}
      <div className="actions-row"><button className="secondary-button" type="button" onClick={() => setCropDraft({ ...cropDraft, zoom: 1, panX: 0, panY: 0 })}>إعادة ضبط</button><button className="secondary-button" type="button" onClick={cancelCropEditor}>إلغاء</button><button className="primary-button" type="button" onClick={() => void confirmCropEditor()} disabled={uploadingStoreImage !== null}>{purpose === "store_logo" ? "اعتماد الشعار" : "اعتماد صورة الغلاف"}</button></div>
    </div>;
  }

  async function confirmCropEditor() {
    if (!cropDraft) return;
    const { x, y, width, height } = normalizedCrop(cropDraft);
    const draft = cropDraft;
    setUploadingStoreImage(draft.purpose === "store_logo" ? "logo" : "cover");
    try {
      const session = loadMerchantSession();
      if (!session?.accessToken) throw new MerchantApiError(ar("unauthorized"), 401);
      const media = await merchantApi.uploadStoreImage(session.accessToken, draft.file, draft.purpose);
      const updated = await merchantApi.processStoreImage(session.accessToken, { sourceMediaId: media.id, purpose: draft.purpose, crop: { x, y, width, height } });
      setStore(updated);
      const key = draft.purpose === "store_logo" ? "logo" : "cover";
      setMediaFeedback((current) => ({ ...current, [key]: key === "logo" ? "تم تحديث شعار المتجر ونشره بنجاح." : "تم تحديث صورة الغلاف ونشرها بنجاح." }));
      cancelCropEditor();
    } catch (caught) {
      const key = draft.purpose === "store_logo" ? "logo" : "cover";
      setMediaErrors((current) => ({ ...current, [key]: caught instanceof MerchantApiError ? caught.message : "تعذر تجهيز الصورة. حاول لاحقاً." }));
    } finally { setUploadingStoreImage(null); }
  }

  async function loadData() {
    setStoreFeedback({ success: "", error: "", sessionExpired: false });
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const [loadedProfile, loadedStore, loadedBranches, loadedReferences] = await Promise.all([
        merchantApi.me(session.accessToken),
        merchantApi.store(session.accessToken),
        merchantApi.branches(session.accessToken),
        merchantApi.intakeReferences(),
      ]);
      setProfile(loadedProfile);
      setStore(loadedStore);
      clearStorePreviews();
      setStoreForm({ nameAr: loadedStore.nameAr ?? "", description: loadedStore.description ?? "", address: loadedStore.address ?? "", phone: loadedStore.phone ?? "", whatsapp: loadedStore.whatsapp ?? "", openingHours: loadedStore.openingHours ?? "" });
      setBranches(loadedBranches);
      setReferences(loadedReferences);
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsLoading(false);
    }
  }

  async function saveStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner || uploadingStoreImage || removingStoreImage) return;
    const errors = { phone: branchPhoneError(storeForm.phone), whatsapp: branchPhoneError(storeForm.whatsapp) };
    setStoreErrors(errors);
    if (errors.phone || errors.whatsapp) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) return setStoreFeedback({ success: "", error: ar("unauthorized"), sessionExpired: true });
    try {
      const updatedStore = await merchantApi.updateStore(session.accessToken, { ...storeForm, phone: storeForm.phone.trim() || null, whatsapp: storeForm.whatsapp.trim() || null });
      setStore(updatedStore);
      setStoreImageErrors({ logo: "", cover: "" });
      setStoreFeedback({ success: "تم حفظ بيانات المتجر.", error: "", sessionExpired: false });
      setIsEditingStore(false);
    } catch (caught) { handleStoreError(caught); }
  }

  async function uploadStoreImage(file: File | undefined, purpose: "store_logo" | "store_cover") {
    if (!isOwner || uploadingStoreImage || removingStoreImage) return;
    setStoreFeedback({ success: "", error: "", sessionExpired: false });
    const session = loadMerchantSession();
    if (!file || !session?.accessToken) return;
    const key = purpose === "store_logo" ? "logo" : "cover";
    setStoreImageErrors((current) => ({ ...current, [key]: "" }));
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setStoreImageErrors((current) => ({ ...current, [key]: "صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP." }));
    if (file.size > 3 * 1024 * 1024) return setStoreImageErrors((current) => ({ ...current, [key]: "حجم الصورة كبير. يرجى اختيار صورة لا تتجاوز 3MB." }));
    setUploadingStoreImage(key);
    setPreviews((current) => {
      if (current[key].startsWith("blob:")) URL.revokeObjectURL(current[key]);
      return { ...current, [key]: URL.createObjectURL(file) };
    });
    try {
      const media = await merchantApi.uploadStoreImage(session.accessToken, file, purpose);
      const updated = await merchantApi.processStoreImage(session.accessToken, {
        sourceMediaId: media.id,
        purpose,
      });
      setStore(updated);
      clearStorePreviews();
      setStoreImageErrors((current) => ({ ...current, [key]: "" }));
      setStoreFeedback({ success: "تم حفظ الصورة.", error: "", sessionExpired: false });
    } catch (caught) {
      clearStorePreviews();
      handleStoreError(caught);
    } finally {
      setUploadingStoreImage(null);
    }
  }

  async function removeStoreImage(key: "logo" | "cover") {
    if (!isOwner || removingStoreImage) return;
    const label = key === "logo" ? "الشعار الحالي" : "صورة الغلاف الحالية";
    if (!window.confirm(`هل تريد إزالة ${label}؟`)) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setStoreFeedback({ success: "", error: ar("unauthorized"), sessionExpired: true });
      return;
    }
    setRemovingStoreImage(key);
    setStoreFeedback({ success: "", error: "", sessionExpired: false });
    setStoreImageErrors((current) => ({ ...current, [key]: "" }));
    try {
      const updated = await merchantApi.updateStoreMedia(
        session.accessToken,
        key === "logo" ? { logoImageId: null } : { coverImageId: null },
      );
      setStore(updated);
      setPreviews((current) => {
        if (current[key].startsWith("blob:")) URL.revokeObjectURL(current[key]);
        return { ...current, [key]: "" };
      });
      setStoreFeedback({
        success: key === "logo" ? "تمت إزالة الشعار." : "تمت إزالة صورة الغلاف.",
        error: "",
        sessionExpired: false,
      });
    } catch (caught) {
      handleStoreError(caught);
    } finally {
      setRemovingStoreImage(null);
    }
  }

  function handleStoreError(caught: unknown) {
    if (caught instanceof MerchantApiError && caught.status === 401) {
      clearMerchantSession();
      setStoreFeedback({ success: "", error: ar("unauthorized"), sessionExpired: true });
      return;
    }
    setStoreFeedback({ success: "", error: caught instanceof MerchantApiError ? caught.message : "تعذر تنفيذ الإجراء، حاول لاحقاً.", sessionExpired: false });
  }

  async function saveBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setBranchSessionExpired(true);
      setBranchFormError(ar("unauthorized"));
      return;
    }
    const reasons = validateBranch(form, cityHasAreaOptions);
    const fieldErrors = { phone: branchPhoneError(form.phone), whatsapp: branchPhoneError(form.whatsapp) };
    setBranchFieldErrors(fieldErrors);
    const nonFieldReasons = reasons.filter((reason) => reason !== fieldErrors.phone && reason !== fieldErrors.whatsapp);
    if (fieldErrors.phone || fieldErrors.whatsapp || nonFieldReasons.length > 0) {
      setBranchSessionExpired(false);
      setBranchFormError(nonFieldReasons.join(" "));
      return;
    }

    const savedCoordinates = branchMapCoordinates(form.latitude, form.longitude);
    const payload: BranchPayload = {
      name: form.name.trim(),
      cityId: form.cityId || undefined,
      areaId: cityHasAreaOptions ? form.areaId || undefined : null,
      address: form.address.trim(),
      phone: form.phone.trim() || undefined,
      whatsapp: form.whatsapp.trim() || undefined,
      ...(savedCoordinates
        ? { latitude: savedCoordinates.lat, longitude: savedCoordinates.lng }
        : {}),
    };

    setIsSaving(true);
    setError("");
    setBranchFormError("");
    setBranchSessionExpired(false);
    setSuccess("");
    try {
      if (form.id) {
        await merchantApi.updateBranch(session.accessToken, form.id, payload);
        setSuccess("تم تعديل الفرع.");
      } else {
        await merchantApi.createBranch(session.accessToken, payload);
        setSuccess("تمت إضافة الفرع.");
        setIsAddingBranch(false);
      }
      setForm(emptyBranchForm);
      await loadData();
    } catch (caught) {
      handleBranchFormError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  function updateBranchContactField(field: "phone" | "whatsapp", value: string) {
    const fieldError = branchPhoneError(value);
    setForm((current) => ({ ...current, [field]: value }));
    setBranchFieldErrors((current) => ({ ...current, [field]: fieldError }));
  }

  async function deactivateBranch(branchId?: string) {
    if (!isOwner) return;
    if (!branchId) return;
    const confirmed = window.confirm("هل تريد إلغاء تفعيل هذا الفرع؟");
    if (!confirmed) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await merchantApi.deactivateBranch(session.accessToken, branchId);
      setSuccess("تم إلغاء تفعيل الفرع بدون حذف البيانات.");
      await loadData();
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  async function reactivateBranch(branchId?: string) {
    if (!isOwner) return;
    if (!branchId) return;
    const confirmed = window.confirm("هل تريد إعادة تفعيل هذا الفرع؟");
    if (!confirmed) return;
    const session = loadMerchantSession();
    if (!session?.accessToken) {
      setError(ar("unauthorized"));
      return;
    }
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      await merchantApi.activateBranch(session.accessToken, branchId);
      setSuccess("تمت إعادة تفعيل الفرع.");
      await loadData();
    } catch (caught) {
      handleError(caught);
    } finally {
      setIsSaving(false);
    }
  }

  function editBranch(branch: MerchantBranch) {
    if (!isOwner) return;
    setForm({
      id: branch.id ?? "",
      name: branch.name ?? "",
      cityId: branch.cityId ?? "",
      areaId: branch.areaId ?? "",
      address: branch.address ?? "",
      phone: branch.phone ?? "",
      whatsapp: branch.whatsapp ?? "",
      latitude: branch.latitude ?? null,
      longitude: branch.longitude ?? null,
    });
    setBranchFormError("");
    setBranchSessionExpired(false);
  }

  function handleError(caught: unknown) {
    if (caught instanceof Error && caught.message === ar("unauthorized")) {
      clearMerchantSession();
      setError(ar("unauthorized"));
      return;
    }
    setError(caught instanceof MerchantApiError ? caught.message : "تعذر تنفيذ الإجراء، حاول لاحقاً.");
  }

  function handleBranchFormError(caught: unknown) {
    if (caught instanceof Error && caught.message === ar("unauthorized")) {
      clearMerchantSession();
      setBranchSessionExpired(true);
      setBranchFormError(ar("unauthorized"));
      return;
    }
    setBranchSessionExpired(false);
    if (caught instanceof MerchantApiError && (caught.status === 400 || caught.status === 409)) {
      const reasons = validateBranch(form, cityHasAreaOptions);
      setBranchFormError(reasons.length > 0 ? reasons.join(" ") : caught.message);
      return;
    }
    setBranchFormError(caught instanceof MerchantApiError ? caught.message : "تعذر تنفيذ الإجراء، حاول لاحقاً.");
  }

  async function loadMapsPrototype() {
    setMapsLoaderState("loading");
    try {
      await loadGoogleMaps();
      setMapsLoaderState("ready");
    } catch {
      setMapsLoaderState("error");
    }
  }

  function branchMapsPrototype() {
    const hasSavedCoordinates = branchMapCoordinates(form.latitude, form.longitude) != null;
    return (
      <section className="card" dir="rtl">
        <h3>موقع الفرع — إعداد الخرائط</h3>
        <button className="secondary-button" type="button" disabled={mapsLoaderState === "loading" || mapsLoaderState === "ready"} onClick={() => void loadMapsPrototype()}>{mapsLoaderState === "loading" ? "جارٍ التحميل…" : "تحميل خدمة الخرائط"}</button>
        {mapsLoaderState === "ready" ? <p className="success-note">تم تحميل خدمة الخرائط بنجاح.</p> : null}
        {mapsLoaderState === "ready" ? <><label className="field" htmlFor="branch-place-search"><span>ابحث عن موقع الفرع</span><input ref={placesSearchRef} id="branch-place-search" name="branchPlaceSearch" type="search" placeholder="اسم متجر أو شارع أو منطقة" autoComplete="off" /></label><p className="helper">{hasSavedCoordinates ? "تم عرض موقع الفرع المحفوظ على الخريطة. يمكنك البحث أو تعديل العلامة." : "ابحث عن متجر أو شارع أو منطقة، أو اختر الموقع مباشرة من الخريطة."}</p><div ref={mapsPrototypeRef} aria-label="خريطة موقع الفرع" style={{ width: "100%", height: 360, marginTop: 12, borderRadius: 12, overflow: "hidden" }} /></> : null}
        {mapsLoaderState === "error" ? <p className="error-message">تعذر تحميل خدمة الخرائط. تحقق من إعداد المفتاح وخدمة Google Maps.</p> : null}
      </section>
    );
  }

  return (
    <MerchantLayout title="بيانات المتجر والفروع" eyebrow="ملف المتجر">
      <div className="grid">
        <section className="card compact-summary">
          <div className="status-row">
            <div>
              <h2>{store?.nameAr || "المتجر"}</h2>
              <p className="helper">إدارة الفروع هنا مرتبطة بالمتجر المسجل للتاجر الحالي فقط.</p>
            </div>
            <Link className="secondary-button compact-action" href="/dashboard">
              العودة للرئيسية
            </Link>
          </div>
          {store ? (
            <div className="details-grid compact-details">
              <Detail label="العنوان" value={store.address} />
              <Detail label="الهاتف" value={store.phone || store.whatsapp} />
              <Detail label="عدد الفروع" value={String(branches.length)} />
            </div>
          ) : null}
        </section>

        <section
          className="card compact-summary store-checklist"
          aria-label="خطوات تعريف المتجر"
        >
          <h2>خطوات تعريف المتجر</h2>
          <p className="helper">
            راجع العناصر التالية لتسهيل ظهور بيانات متجرك للعملاء.
          </p>
          <div className="checklist-grid store-checklist-grid">
            {profileChecklist.map((item) => (
              <div
                className={`check-item store-checklist-item ${
                  item.done ? "is-complete" : "is-missing"
                }`}
                key={item.label}
              >
                <span className="checklist-icon" aria-hidden="true">
                  {item.done ? "✓" : "○"}
                </span>
                <div>
                  <strong>{item.label}</strong>
                  <p className="muted">{item.done ? "مضاف" : "غير مضاف"}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {error ? (
          <p className="error-message">
            {error}{" "}
            <Link href="/" className="secondary-button compact-action">
              تسجيل الدخول من جديد
            </Link>
          </p>
        ) : null}
        {success ? <p className="success-note">{success}</p> : null}

        <section className="card">
          <h2>بيانات المتجر</h2>
          {!canEditStore ? <><div className="details-grid compact-details"><Detail label="الفئة" value={categoryName} /><Detail label="العنوان" value={store?.address} /><Detail label="الهاتف" value={store?.phone} /></div><div className="store-media-previews"><div><strong className="store-media-title">شعار المتجر</strong>{(previews.logo || resolveImageUrl(store?.logoImageUrl)) ? <img src={previews.logo || resolveImageUrl(store?.logoImageUrl) || ""} alt="شعار المتجر" className="upload-preview store-logo-preview" /> : <div className="image-empty-state">لا يوجد شعار محفوظ</div>}</div><div><strong className="store-media-title">صورة الغلاف</strong>{(previews.cover || resolveImageUrl(store?.coverImageUrl)) ? <img src={previews.cover || resolveImageUrl(store?.coverImageUrl) || ""} alt="غلاف المتجر" className="upload-preview store-cover-preview" /> : <div className="image-empty-state">لا توجد صورة غلاف محفوظة</div>}</div></div>{isOwner ? <button className="primary-button" type="button" onClick={() => { clearStorePreviews(); setStoreFeedback({ success: "", error: "", sessionExpired: false }); setStoreImageErrors({ logo: "", cover: "" }); setMediaFeedback({ logo: "", cover: "" }); setMediaErrors({ logo: "", cover: "" }); setCropDraft(null); setIsEditingStore(true); }}>تعديل بيانات المتجر</button> : null}</> :
          <form className="form-grid" onSubmit={saveStore} noValidate>
            <label className="field" htmlFor="store-name"><span>اسم المتجر</span><input id="store-name" name="nameAr" value={storeForm.nameAr} onChange={(event) => setStoreForm({ ...storeForm, nameAr: event.target.value })} /></label>
            <label className="field" htmlFor="store-description"><span>الوصف</span><textarea id="store-description" name="description" value={storeForm.description} onChange={(event) => setStoreForm({ ...storeForm, description: event.target.value })} /></label>
            <label className="field" htmlFor="store-address"><span>العنوان</span><input id="store-address" name="address" value={storeForm.address} onChange={(event) => setStoreForm({ ...storeForm, address: event.target.value })} /></label>
            <label className="field" htmlFor="store-phone"><span>الهاتف</span><input id="store-phone" name="phone" className="ltr-input" aria-invalid={Boolean(storeErrors.phone)} value={storeForm.phone} onChange={(event) => { const phone = event.target.value; setStoreForm({ ...storeForm, phone }); setStoreErrors({ ...storeErrors, phone: branchPhoneError(phone) }); }} />{storeErrors.phone ? <small className="error-message">{storeErrors.phone}</small> : null}</label>
            <label className="field" htmlFor="store-whatsapp"><span>واتساب</span><input id="store-whatsapp" name="whatsapp" className="ltr-input" aria-invalid={Boolean(storeErrors.whatsapp)} value={storeForm.whatsapp} onChange={(event) => { const whatsapp = event.target.value; setStoreForm({ ...storeForm, whatsapp }); setStoreErrors({ ...storeErrors, whatsapp: branchPhoneError(whatsapp) }); }} />{storeErrors.whatsapp ? <small className="error-message">{storeErrors.whatsapp}</small> : null}</label>
            <label className="field" htmlFor="store-hours"><span>ساعات العمل</span><input id="store-hours" name="openingHours" value={storeForm.openingHours} onChange={(event) => setStoreForm({ ...storeForm, openingHours: event.target.value })} /></label>
            <div className="store-upload-grid">
              <div className="field store-logo-upload">
                <span className="store-media-title">شعار المتجر</span>
                {(previews.logo || resolveImageUrl(store?.logoImageUrl)) ? <img src={previews.logo || resolveImageUrl(store?.logoImageUrl) || ""} alt="معاينة شعار المتجر" className="upload-preview store-logo-preview" /> : <div className="image-empty-state">لا يوجد شعار محفوظ</div>}
                <small className="helper">يُنصح بصورة مربعة. JPG أو PNG أو WebP، بحد أقصى 3 MB.</small>
                <input className="visually-hidden" id="store-logo" name="storeLogo" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingStoreImage !== null || removingStoreImage !== null} onChange={(event) => openCropEditor(event.target.files?.[0], "store_logo")} />
                <label className="secondary-button compact-action upload-trigger" aria-disabled={uploadingStoreImage !== null || removingStoreImage !== null} htmlFor="store-logo">{uploadingStoreImage === "logo" ? "جارٍ الرفع…" : "اختيار شعار"}</label>
                {store?.logoImageUrl ? <button className="secondary-button compact-action danger-action" type="button" disabled={uploadingStoreImage !== null || removingStoreImage !== null} onClick={() => void removeStoreImage("logo")}>{removingStoreImage === "logo" ? "جارٍ الإزالة…" : "إزالة الشعار"}</button> : null}
                {mediaFeedback.logo ? <p className="success-note" role="status">{mediaFeedback.logo}</p> : null}
                {storeImageErrors.logo ? <small className="error-message">{storeImageErrors.logo}</small> : null}
              </div>
              <div className="field store-cover-upload">
                <span className="store-media-title">صورة الغلاف</span>
                {(previews.cover || resolveImageUrl(store?.coverImageUrl)) ? <img src={previews.cover || resolveImageUrl(store?.coverImageUrl) || ""} alt="معاينة غلاف المتجر" className="upload-preview store-cover-preview" /> : <div className="image-empty-state">لا توجد صورة غلاف محفوظة</div>}
                <small className="helper">يُنصح بصورة عريضة. JPG أو PNG أو WebP، بحد أقصى 3 MB.</small>
                <input className="visually-hidden" id="store-cover" name="storeCover" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingStoreImage !== null || removingStoreImage !== null} onChange={(event) => openCropEditor(event.target.files?.[0], "store_cover")} />
                <label className="secondary-button compact-action upload-trigger" aria-disabled={uploadingStoreImage !== null || removingStoreImage !== null} htmlFor="store-cover">{uploadingStoreImage === "cover" ? "جارٍ الرفع…" : "اختيار صورة غلاف"}</label>
                {store?.coverImageUrl ? <button className="secondary-button compact-action danger-action" type="button" disabled={uploadingStoreImage !== null || removingStoreImage !== null} onClick={() => void removeStoreImage("cover")}>{removingStoreImage === "cover" ? "جارٍ الإزالة…" : "إزالة صورة الغلاف"}</button> : null}
                {mediaFeedback.cover ? <p className="success-note" role="status">{mediaFeedback.cover}</p> : null}
                {storeImageErrors.cover ? <small className="error-message">{storeImageErrors.cover}</small> : null}
              </div>
              <div style={{ gridColumn: "1 / -1", width: "100%" }}>
                {cropDraft?.purpose === "store_logo" ? cropEditor("store_logo") : null}
                {cropDraft?.purpose === "store_cover" ? cropEditor("store_cover") : null}
              </div>
            </div>
            <div className="actions-row"><button className="primary-button" type="submit">حفظ بيانات المتجر</button><button className="secondary-button" type="button" onClick={() => { clearStorePreviews(); setStoreImageErrors({ logo: "", cover: "" }); setStoreFeedback({ success: "", error: "", sessionExpired: false }); setIsEditingStore(false); }}>إلغاء</button></div>
          </form>
          }
          {storeFeedback.success ? <p className="success-note">{storeFeedback.success}</p> : null}
          {storeFeedback.error ? <p className="error-message">{storeFeedback.error} {storeFeedback.sessionExpired ? <Link href="/login" className="secondary-button compact-action">تسجيل الدخول من جديد</Link> : null}</p> : null}
        </section>

        {isOwner && !form.id && isAddingBranch ? (
        <section className="card">
          <h2>إضافة فرع</h2>
          {branchMapsPrototype()}
          <form className="form-grid" onSubmit={saveBranch} noValidate>
            <div className="two-col">
              <label className="field">
                <span>اسم الفرع <small className="field-mark">مطلوب</small></span>
                <input
                  id="create-branch-name"
                  name="branchName"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="field">
                <span>الهاتف <small className="field-mark optional">اختياري</small></span>
                <input id="branch-phone" name="phone"
                  className={`ltr-input ${branchFieldErrors.phone ? "input-error" : ""}`}
                  aria-invalid={Boolean(branchFieldErrors.phone)}
                  value={form.phone}
                  onChange={(event) => updateBranchContactField("phone", event.target.value)}
                />
                {branchFieldErrors.phone ? <small className="error-message">{branchFieldErrors.phone}</small> : null}
              </label>
            </div>
            <div className="two-col">
              <label className="field">
                <span>المدينة <small className="field-mark">مطلوب</small></span>
                <select
                  id="create-branch-city"
                  name="branchCity"
                  value={form.cityId}
                  onChange={(event) => setForm({ ...form, cityId: event.target.value, areaId: "" })}
                >
                  <option value="">اختر المدينة</option>
                  {references.cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.nameAr || city.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>المنطقة {cityHasAreaOptions ? <small className="field-mark">مطلوب</small> : null}</span>
                <select
                  id="create-branch-area"
                  name="branchArea"
                  value={form.areaId}
                  onChange={(event) => setForm({ ...form, areaId: event.target.value })}
                  disabled={!form.cityId || !cityHasAreaOptions}
                >
                  {!form.cityId ? <option value="">اختر المدينة أولاً</option> : null}
                  {form.cityId && !cityHasAreaOptions ? <option value="">غير محدد</option> : null}
                  {cityHasAreaOptions ? <option value="">اختر المنطقة</option> : null}
                  {cityAreas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.nameAr || area.id}
                    </option>
                  ))}
                </select>
                {form.cityId && !cityHasAreaOptions ? (
                  <small className="helper">لا توجد مناطق مضافة لهذه المدينة حالياً. سيتم حفظ الفرع بدون منطقة محددة.</small>
                ) : null}
              </label>
            </div>
            <label className="field">
              <span>العنوان <small className="field-mark">مطلوب</small></span>
              <input
                id="create-branch-address"
                name="branchAddress"
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </label>
            <label className="field">
              <span>واتساب <small className="field-mark optional">اختياري</small></span>
              <input id="branch-whatsapp" name="whatsapp"
                className={`ltr-input ${branchFieldErrors.whatsapp ? "input-error" : ""}`}
                aria-invalid={Boolean(branchFieldErrors.whatsapp)}
                value={form.whatsapp}
                onChange={(event) => updateBranchContactField("whatsapp", event.target.value)}
              />
              {branchFieldErrors.whatsapp ? <small className="error-message">{branchFieldErrors.whatsapp}</small> : null}
            </label>
            <div className="actions-row">
              <button className="primary-button" type="submit" disabled={isSaving || isLoading}>
                إضافة فرع
              </button>
              <button className="secondary-button" type="button" onClick={() => { setForm(emptyBranchForm); setIsAddingBranch(false); }}>إلغاء</button>
            </div>
            {branchFormError ? (
              <p className="error-message">
                {branchFormError}{" "}
                {branchSessionExpired ? (
                  <Link href="/" className="secondary-button compact-action">
                    تسجيل الدخول من جديد
                  </Link>
                ) : null}
              </p>
            ) : null}
          </form>
        </section>
        ) : null}

        <section className="card">
          <h2>الفروع</h2>
          {isOwner && !form.id ? <button className="primary-button compact-action" type="button" onClick={() => setIsAddingBranch(true)}>إضافة فرع جديد</button> : null}
          <p className="helper">مرتبة حسب الحالة، النشطة أولاً.</p>
          {isLoading ? <p className="helper">جاري تحميل البيانات...</p> : null}
          {!isLoading && orderedBranches.length === 0 ? <p className="helper">لا توجد فروع حالياً.</p> : null}
          <div className="branch-filter-row" role="group" aria-label="تصفية الفروع">
            {[
              { key: "all", label: "الكل", count: branchCounts.all },
              { key: "active", label: "نشطة", count: branchCounts.active },
              { key: "inactive", label: "غير نشطة", count: branchCounts.inactive },
            ].map((filter) => (
              <button
                className={`secondary-button filter-button branch-filter-${filter.key} ${branchFilter === filter.key ? "active-filter" : ""}`}
                type="button"
                key={filter.key}
                onClick={() => setBranchFilter(filter.key as BranchFilter)}
              >
                <span>{filter.label}</span>
                <span className="filter-count" aria-label={`عدد الفروع: ${filter.count}`}>
                  {filter.count}
                </span>
              </button>
            ))}
          </div>
          {!isLoading && orderedBranches.length > 0 && visibleBranches.length === 0 ? (
            <p className="helper">لا توجد فروع ضمن هذا الفلتر.</p>
          ) : null}
          <div className="attention-list branch-management-list">
            {visibleBranches.map((branch) => (
              <article
                className={`branch-card ${form.id === branch.id ? "editing-branch-card" : ""}`}
                key={branch.id || branch.name || branch.address}
              >
                <div className="branch-card-content">
                  <strong>{branch.name || "فرع بدون اسم"}</strong>
                  {branchLocationLabel(branch, references) ? (
                    <p className="muted">{branchLocationLabel(branch, references)}</p>
                  ) : null}
                  <p className="muted">{branch.address || "عنوان غير متوفر"}</p>
                  <p className="muted branch-contact">
                    {branch.phone || branch.whatsapp ? (
                      <span className="ltr-value" dir="ltr">{branch.phone || branch.whatsapp}</span>
                    ) : (
                      <span>لا يوجد رقم تواصل</span>
                    )}
                  </p>
                </div>
                <div className="actions-row branch-card-actions">
                  <span className={`badge ${branch.status === "active" ? "success" : "neutral"}`}>
                    {branch.status === "active" ? "نشط" : "غير نشط"}
                  </span>
                  {isOwner ? (
                    <>
                      <button
                        className="secondary-button compact-action"
                        type="button"
                        onClick={() => editBranch(branch)}
                      >
                        تعديل
                      </button>
                      {branch.status === "active" ? (
                        <button
                          className="danger-button compact-action"
                          type="button"
                          disabled={isSaving}
                          onClick={() => deactivateBranch(branch.id)}
                        >
                          إلغاء تفعيل
                        </button>
                      ) : (
                        <button
                          className="secondary-button compact-action"
                          type="button"
                          disabled={isSaving}
                          onClick={() => reactivateBranch(branch.id)}
                        >
                          إعادة تفعيل
                        </button>
                      )}
                    </>
                  ) : null}
                </div>
                {isOwner && form.id && form.id === branch.id ? (
                  <form
                    ref={editingFormRef}
                    className="form-grid inline-branch-form"
                    onSubmit={saveBranch}
                    noValidate
                  >
                    <div className="inline-edit-heading">
                      <h3>تعديل الفرع: {form.name || branch.name || "فرع"}</h3>
                      <span className="editing-state-badge">قيد التعديل</span>
                    </div>
                    {branchMapsPrototype()}
                    <div className="two-col">
                      <label className="field">
                        <span>اسم الفرع <small className="field-mark">مطلوب</small></span>
                        <input
                          id="edit-branch-name"
                          name="branchName"
                          value={form.name}
                          onChange={(event) => setForm({ ...form, name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>الهاتف <small className="field-mark optional">اختياري</small></span>
                        <input id="edit-branch-phone" name="phone"
                          className={`ltr-input ${branchFieldErrors.phone ? "input-error" : ""}`}
                          aria-invalid={Boolean(branchFieldErrors.phone)}
                          value={form.phone}
                          onChange={(event) => updateBranchContactField("phone", event.target.value)}
                        />
                        {branchFieldErrors.phone ? <small className="error-message">{branchFieldErrors.phone}</small> : null}
                      </label>
                    </div>
                    <div className="two-col">
                      <label className="field">
                        <span>المدينة <small className="field-mark">مطلوب</small></span>
                        <select
                          id="edit-branch-city"
                          name="branchCity"
                          value={form.cityId}
                          onChange={(event) => setForm({ ...form, cityId: event.target.value, areaId: "" })}
                        >
                          <option value="">اختر المدينة</option>
                          {references.cities.map((city) => (
                            <option key={city.id} value={city.id}>
                              {city.nameAr || city.id}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>المنطقة {cityHasAreaOptions ? <small className="field-mark">مطلوب</small> : null}</span>
                        <select
                          id="edit-branch-area"
                          name="branchArea"
                          value={form.areaId}
                          onChange={(event) => setForm({ ...form, areaId: event.target.value })}
                          disabled={!form.cityId || !cityHasAreaOptions}
                        >
                          {!form.cityId ? <option value="">اختر المدينة أولاً</option> : null}
                          {form.cityId && !cityHasAreaOptions ? <option value="">غير محدد</option> : null}
                          {cityHasAreaOptions ? <option value="">اختر المنطقة</option> : null}
                          {cityAreas.map((area) => (
                            <option key={area.id} value={area.id}>
                              {area.nameAr || area.id}
                            </option>
                          ))}
                        </select>
                        {form.cityId && !cityHasAreaOptions ? (
                          <small className="helper">لا توجد مناطق مضافة لهذه المدينة حالياً. سيتم حفظ الفرع بدون منطقة محددة.</small>
                        ) : null}
                      </label>
                    </div>
                    <label className="field">
                      <span>عنوان الفرع <small className="field-mark">مطلوب</small></span>
                      <input
                        id="edit-branch-address"
                        name="branchAddress"
                        value={form.address}
                        onChange={(event) => setForm({ ...form, address: event.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>واتساب <small className="field-mark optional">اختياري</small></span>
                      <input id="edit-branch-whatsapp" name="whatsapp"
                        className={`ltr-input ${branchFieldErrors.whatsapp ? "input-error" : ""}`}
                        aria-invalid={Boolean(branchFieldErrors.whatsapp)}
                        value={form.whatsapp}
                        onChange={(event) => updateBranchContactField("whatsapp", event.target.value)}
                      />
                      {branchFieldErrors.whatsapp ? <small className="error-message">{branchFieldErrors.whatsapp}</small> : null}
                    </label>
                    {branchFormError ? (
                      <p className="error-message">
                        {branchFormError}{" "}
                        {branchSessionExpired ? (
                          <Link href="/" className="secondary-button compact-action">
                            تسجيل الدخول من جديد
                          </Link>
                        ) : null}
                      </p>
                    ) : null}
                    <div className="actions-row">
                      <button className="primary-button compact-action" type="submit" disabled={isSaving || isLoading}>
                        حفظ التعديل
                      </button>
                      <button
                        className="secondary-button compact-action"
                        type="button"
                        onClick={() => {
                          setForm(emptyBranchForm);
                          setBranchFormError("");
                          setBranchSessionExpired(false);
                        }}
                      >
                        إلغاء التعديل
                      </button>
                    </div>
                  </form>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      </div>
    </MerchantLayout>
  );
}

function buildProfileChecklist(
  store: MerchantStore | null,
  branches: MerchantBranch[],
) {
  return [
    { label: "شعار المتجر", done: Boolean(store?.logoImageUrl) },
    { label: "صورة الغلاف", done: Boolean(store?.coverImageUrl) },
    { label: "وصف المتجر", done: Boolean(store?.description?.trim()) },
    {
      label: "وسيلة تواصل",
      done: Boolean(store?.phone?.trim() || store?.whatsapp?.trim()),
    },
    { label: "ساعات العمل", done: Boolean(store?.openingHours?.trim()) },
    {
      label: "فرع نشط",
      done: branches.some((branch) => branch.status === "active"),
    },
  ];
}

function branchLocationLabel(
  branch: MerchantBranch,
  references: IntakeReference,
): string {
  const city = references.cities.find((item) => item.id === branch.cityId)?.nameAr;
  const area = branch.areaId
    ? references.areas.find((item) => item.id === branch.areaId)?.nameAr
    : undefined;
  return [city, area].filter(Boolean).join(" · ");
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  const isContactValue = label.includes("الهاتف") || label.includes("واتساب") || label.includes("البريد");
  return (
    <div className="detail-item">
      <span className="muted">{label}</span>
      <strong className={isContactValue ? "ltr-value" : undefined}>{value?.trim() || "غير متوفر"}</strong>
    </div>
  );
}

function validateBranch(form: BranchForm, cityHasAreaOptions: boolean): string[] {
  const reasons: string[] = [];
  if (!form.name.trim()) reasons.push("اسم الفرع مطلوب.");
  if (!form.cityId) reasons.push("المدينة مطلوبة.");
  if (cityHasAreaOptions && !form.areaId) reasons.push("المنطقة مطلوبة.");
  if (!form.address.trim()) reasons.push("عنوان الفرع مطلوب.");
  const phoneError = branchPhoneError(form.phone);
  if (phoneError) reasons.push(phoneError);
  const whatsappError = branchPhoneError(form.whatsapp);
  if (whatsappError) reasons.push(whatsappError);
  return reasons;
}

function branchPhoneError(value: string): string {
  const phone = value.trim();
  if (!phone) return "";
  if (/[^0-9+]/.test(phone) || phone.includes("+") && !phone.startsWith("+")) return "رقم الهاتف يجب أن يحتوي على أرقام فقط.";
  if (phone.length > 13) return "رقم الهاتف أطول من الحد المسموح.";
  return /^(\+218|0)?9[1-6]\d{7}$/.test(phone) ? "" : "رقم الهاتف غير صالح.";
}

function branchMapCoordinates(latitude: number | null, longitude: number | null): MapCoordinates | null {
  if (latitude == null || longitude == null || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { lat: latitude, lng: longitude };
}

function mapCoordinatesFromLatLng(location?: GoogleLatLng | null): MapCoordinates | null {
  if (!location) return null;
  return branchMapCoordinates(location.lat(), location.lng());
}

function sortBranchesForDisplay(branches: MerchantBranch[]): MerchantBranch[] {
  return [...branches].sort((first, second) => {
    if (first.status === "active" && second.status !== "active") return -1;
    if (first.status !== "active" && second.status === "active") return 1;
    return branchTime(second) - branchTime(first);
  });
}

function branchTime(branch: MerchantBranch): number {
  const value = branch.updatedAt || branch.createdAt;
  const timestamp = value ? new Date(value).getTime() : 0;
  return Number.isNaN(timestamp) ? 0 : timestamp;
}
