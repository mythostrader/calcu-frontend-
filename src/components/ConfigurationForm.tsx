import React, { useState, useEffect, useRef, useMemo } from 'react';
import type {
  ProductCategory,
  ShutterType,
  AccessoriesSelection,
  QuotationLineItem,
  GrillBarOptionKey,
  GrillBarOptionSelection,
} from '../types/quotation';
import {
  calculateItemPrice,
  pattaKambiSqft,
  formatStandardCatalogProductTitle,
  getWindowVariantOptions,
  calculateWindowPartitions,
  EXTRA_GRILL_BAR_META,
  GRILL_BAR_CATEGORIES,
  LEGACY_EXTRA_GRILL_BAR_META,
  buildDefaultExtraGrillOptions,
} from '../lib/calculator';
import { usePriceMaster } from '../context/PriceMasterContext';
import { ACCESSORIES_CATALOG, DOOR_FRAME_RATES, W02_CATALOG, W02W_CATALOG } from '../data/pricing';
import { PartitionConfigModal } from './PartitionConfigModal';
import { ShortcutSettingsPanel } from './ShortcutSettingsPanel';
import { NumericInput } from './NumericInput';
import { QuickCalculator } from './QuickCalculator';

import {
  SHORTCUTS_EVENT,
  loadShortcutsConfig,
  matchesShortcut,
} from '../lib/shortcuts';
import {
  Plus,
  Shield,
  Sliders,
  Info,
  DollarSign,
  ChevronDown,
  Keyboard,
  X,
  ChevronUp,
  Minimize2,
  Maximize2,
  Lock,
  Unlock,
  TrendingUp,
  Copy,
  Check,
  Ruler,
  StickyNote,
  Trash2,
  Save,
  Bookmark,
  ArrowLeftRight,
  Calculator,
} from 'lucide-react';

interface ConfigurationFormProps {
  onAddItem: (item: Omit<QuotationLineItem, 'id'>) => void;
  editingItem: QuotationLineItem | null;
  onCancelEdit?: () => void;
}

export const ConfigurationForm: React.FC<ConfigurationFormProps> = ({
  onAddItem,
  editingItem,
  onCancelEdit,
}) => {
  const { rates } = usePriceMaster();
  const [category, setCategory] = useState<ProductCategory>('window');

  // Custom Mode (6th category) state
  interface CustomDraftItem {
    id: string;
    name: string;
    width: number;
    height: number;
    quantity: number;
    basePrice: number;
    marginPct: number;
    accessories?: AccessoriesSelection;
    extraGrillOptions?: Record<GrillBarOptionKey, GrillBarOptionSelection>;
    pattaKambiEnabled?: boolean;
    pattaKambiXValue?: number;
    pattaKambiAmount?: number;
    pattaKambiSqft?: number;
    pattaKambiCost?: { sqft: string; xValue: number; amount: string };
    accessoriesList?: import('../types/quotation').AccessoryLineCalculated[];
    accessoriesTotal?: number;
    extraGrillBreakdowns?: import('../types/quotation').GrillBarOptionCalculated[];
    extraGrillTotal?: number;
    pattaEnabled?: boolean;
    pattaTotalCm?: number;
    pattaX?: number;
    pattaQty?: string;
    pattaAmount?: number;
  }
  const [customName, setCustomName] = useState<string>('');
  const [customWidth, setCustomWidth] = useState<number>(100);
  const [customHeight, setCustomHeight] = useState<number>(120);
  const [customQty, setCustomQty] = useState<number>(1);
  const [customBasePrice, setCustomBasePrice] = useState<number>(0);
  const prevCustomExtrasRef = useRef<number>(0);
  const [customMarginPct, setCustomMarginPct] = useState<number>(0);
  const [customSuggestOpen, setCustomSuggestOpen] = useState<boolean>(false);
  const [customStagingList, setCustomStagingList] = useState<CustomDraftItem[]>([]);

  // Custom Mode PATTA: Amount = (Total CM / 600) × X, Qty optional (defaults to 1 when empty)
  const [pattaEnabled, setPattaEnabled] = useState<boolean>(false);
  const [pattaTotalCm, setPattaTotalCm] = useState<number>(0);
  const [pattaX, setPattaX] = useState<number>(0);
  const [pattaQty, setPattaQty] = useState<string>('');
  const pattaAmount = useMemo(() => {
    if (!pattaEnabled) return 0;
    const cm = Number(pattaTotalCm) || 0;
    const x = Number(pattaX) || 0;
    if (cm <= 0 || x === 0) return 0;
    const q = pattaQty.trim() !== '' && Number(pattaQty) > 0 ? Number(pattaQty) : 1;
    return Math.round(((cm / 600) * x) * q);
  }, [pattaEnabled, pattaTotalCm, pattaX, pattaQty]);

  const doorSetSuggestions = React.useMemo(() => {
    const list: Array<{
      code: string;
      name: string;
      width: number;
      height: number;
      basePrice: number;
    }> = [];
    DOOR_FRAME_RATES.forEach((df) => {
      const w =
        df.section === '10"x4"'
          ? 130
          : ['6"x3"', '6"x4"', '7"x3"', '7"x4"', '8"x4"', '9"x4"'].includes(df.section)
          ? 110
          : 90;
      const h = 210;
      const isMain = ['6"x4"', '7"x4"', '8"x4"', '9"x4"', '10"x4"'].includes(df.section);
      const codeNoSill = isMain ? 'MD' : 'D1';
      const codeSill = isMain ? 'MDS' : 'DS';
      const noSillPrice = calculateItemPrice({
        category: 'door_frame',
        code: codeNoSill,
        panelCount: 1,
        width: w,
        height: h,
        shutterType: 'without_shutter',
        doorSection: df.section,
        withSill: false,
        ss304Enabled: false,
        ss304Rate: 0,
        fertechPoliEnabled: false,
        fertechPoliRate: 0,
        fertechPoliShutters: 0,
        pattaKambiEnabled: false,
        pattaKambiXValue: 0,
        accessories: {
          boxPartition: 0,
          splitPartition: 0,
          louverDesign: 0,
          checkDesign: 0,
          simpleDesign: 0,
        },
        quantity: 1,
        priceIncreasePercentage: 0,
        priceMaster: rates,
      }).finalUnitPrice;
      const sillPrice = calculateItemPrice({
        category: 'door_frame',
        code: codeSill,
        panelCount: 1,
        width: w,
        height: h,
        shutterType: 'without_shutter',
        doorSection: df.section,
        withSill: true,
        ss304Enabled: false,
        ss304Rate: 0,
        fertechPoliEnabled: false,
        fertechPoliRate: 0,
        fertechPoliShutters: 0,
        pattaKambiEnabled: false,
        pattaKambiXValue: 0,
        accessories: {
          boxPartition: 0,
          splitPartition: 0,
          louverDesign: 0,
          checkDesign: 0,
          simpleDesign: 0,
        },
        quantity: 1,
        priceIncreasePercentage: 0,
        priceMaster: rates,
      }).finalUnitPrice;

      list.push({
        code: codeNoSill,
        name: `${codeNoSill} (${df.section}) – ${isMain ? 'Main Door Set' : 'Door Set'} Without Sill`,
        width: w,
        height: h,
        basePrice: noSillPrice,
      });
      list.push({
        code: codeSill,
        name: `${codeSill} (${df.section}) – ${isMain ? 'Main Door Set' : 'Door Set'} With Sill`,
        width: w,
        height: h,
        basePrice: sillPrice,
      });
    });

    // All Window, Kitchen Window, French Window & Ventilator models (With & Without Shutter)
    const addCatalogModels = (
      catalog: typeof W02W_CATALOG,
      shutterType: 'with_shutter' | 'without_shutter'
    ) => {
      catalog.forEach((item) => {
        const code = item.code.toUpperCase();
        const cat: ProductCategory = code.startsWith('KW')
          ? 'kitchen_window'
          : code.startsWith('FW')
            ? 'french_window'
            : code.startsWith('V')
              ? 'ventilator'
              : 'window';
        const numMatch = code.match(/(\d+)/);
        const pCount = numMatch ? Number(numMatch[1]) : 1;
        const catalogPrice = calculateItemPrice({
          category: cat,
          code,
          panelCount: pCount,
          width: item.width,
          height: item.height,
          shutterType,
          ss304Enabled: false,
          ss304Rate: 0,
          fertechPoliEnabled: false,
          fertechPoliRate: 0,
          fertechPoliShutters: 0,
          pattaKambiEnabled: false,
          pattaKambiXValue: 0,
          accessories: {
            boxPartition: 0,
            splitPartition: 0,
            louverDesign: 0,
            checkDesign: 0,
            simpleDesign: 0,
          },
          quantity: 1,
          priceIncreasePercentage: 0,
          priceMaster: rates,
        }).finalUnitPrice;
        const baseName = formatStandardCatalogProductTitle({
          category: cat,
          code,
          panelCount: pCount,
          shutterType,
        });
        list.push({
          code,
          name: baseName,
          width: item.width,
          height: item.height,
          basePrice: catalogPrice,
        });
        if (cat === 'window' || cat === 'french_window') {
          const variants = getWindowVariantOptions(
            pCount,
            cat === 'french_window' ? 'FW' : 'W'
          );
          variants.forEach((v) => {
            if (!v.variant) return;
            const vCode = `${cat === 'french_window' ? 'FW' : 'W'}${pCount}${v.variant}`;
            const vName = formatStandardCatalogProductTitle({
              category: cat,
              code: vCode,
              panelCount: pCount,
              shutterType,
            });
            list.push({
              code: vCode,
              name: vName,
              width: item.width,
              height: item.height,
              basePrice: catalogPrice,
            });
          });
        }
      });
    };

    addCatalogModels(W02W_CATALOG, 'with_shutter');
    addCatalogModels(W02_CATALOG, 'without_shutter');

    list.push(
      {
        code: 'DCW',
        name: 'DCW (5" × 3") – Four Panel Multipurpose Window With Shutters',
        width: 200,
        height: 140,
        basePrice: 0,
      },
      {
        code: 'SD',
        name: 'SD (5" × 3") – Four Panel Sliding Window With Shutters',
        width: 200,
        height: 140,
        basePrice: 0,
      },
      {
        code: 'BFW',
        name: 'BFW (5" × 3") – Four Panel Bi-Folding Window With Shutters',
        width: 200,
        height: 140,
        basePrice: 0,
      },
      {
        code: 'FW',
        name: 'FW (5" × 3") – Four Panel Folding Window With Shutters',
        width: 200,
        height: 140,
        basePrice: 0,
      },
      {
        code: 'CW',
        name: 'CW (4" × 2½") – Corner Window',
        width: 100,
        height: 140,
        basePrice: 0,
      },
      {
        code: 'FGW',
        name: 'FGW (4" × 2½") – Fixed Glass Window',
        width: 100,
        height: 140,
        basePrice: 0,
      }
    );

    return list;
  }, [rates]);

  const filteredDoorSetSuggestions = React.useMemo(() => {
    const q = customName.trim().toLowerCase();
    if (!q) return doorSetSuggestions;
    return doorSetSuggestions.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [customName, doorSetSuggestions]);

  const computeCustomFinalUnitPrice = (base: number, pct: number) => {
    const cleanBase = Math.max(0, Number(base) || 0);
    const cleanPct = Math.min(99, Math.max(0, Number(pct) || 0));
    if (cleanPct <= 0) return Math.round(cleanBase);
    return Math.round((cleanBase / (100 - cleanPct)) * 100);
  };
  const [title, setTitle] = useState('');
  const [panelCount, setPanelCount] = useState<number>(2);
  const [windowVariant, setWindowVariant] = useState<'' | 'A' | 'B' | 'C' | 'D'>('');
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
  const widthInputRef = useRef<HTMLInputElement | null>(null);
  const heightInputRef = useRef<HTMLInputElement | null>(null);
  const qtyInputRef = useRef<HTMLInputElement | null>(null);
  const [width, setWidth] = useState<number>(100);
  const [height, setHeight] = useState<number>(140);
  const [shutterType, setShutterType] = useState<ShutterType>('with_shutter');

  // Door frame specific
  const [doorCode, setDoorCode] = useState<string>('D1');
  const [doorSection, setDoorSection] = useState<string>('4"x2½"');
  const [withSill, setWithSill] = useState<boolean>(false);

  // Ventilator code
  const [ventCode, setVentCode] = useState<string>('V1');

  // SS304 Square Tube + 12mm / 16mm / 20mm Rods + SS304 Round Tube (Same Formula)
  const [ss304Enabled, setSs304Enabled] = useState<boolean>(false);
  const [ss304Rate, setSs304Rate] = useState<number>(() => rates.ss304Rate || 150);
  const [extraGrillOptions, setExtraGrillOptions] = useState<
    Record<GrillBarOptionKey, GrillBarOptionSelection>
  >(() => buildDefaultExtraGrillOptions(rates));

  // Fertech Poli Shutter Profile (2.5" x 0.75" @ ₹200 / 600 cm)
  const [fertechPoliEnabled, setFertechPoliEnabled] = useState<boolean>(false);
  const [fertechPoliRate, setFertechPoliRate] = useState<number>(() => rates.shutterRate || rates.fertechPoliRate || 200);
  const [fertechPoliShutters, setFertechPoliShutters] = useState<number>(1);
  const [fertechHasPartition, setFertechHasPartition] = useState<boolean>(false);
  const [fertechUpperHeight, setFertechUpperHeight] = useState<number>(50);
  const [fertechLowerHeight, setFertechLowerHeight] = useState<number>(130);
  const [fertechColumns, setFertechColumns] = useState<import('../types/quotation').ColumnPartitionConfig[]>([]);
  const [showPartitionModal, setShowPartitionModal] = useState<boolean>(false);

  // Patta Kambi (Square Feet calculation & optional costing)
  const [pattaKambiEnabled, setPattaKambiEnabled] = useState<boolean>(false);
  const [pattaKambiXValue, setPattaKambiXValue] = useState<number>(() => rates.pattaKambiRate || 50);

  // Auto-sync rates with Fixed Price Master whenever master rates update
  useEffect(() => {
    if (rates.ss304Rate !== undefined) setSs304Rate(rates.ss304Rate);
    setExtraGrillOptions((prev) => {
      const next = { ...prev };
      for (const meta of EXTRA_GRILL_BAR_META) {
        const masterVal = rates[meta.priceMasterKey];
        if (masterVal !== undefined) {
          next[meta.key] = { ...next[meta.key], rate: masterVal };
        }
      }
      return next;
    });
    if (rates.shutterRate !== undefined || rates.fertechPoliRate !== undefined) {
      setFertechPoliRate(rates.shutterRate || rates.fertechPoliRate || 200);
    }
    if (rates.pattaKambiRate !== undefined) setPattaKambiXValue(rates.pattaKambiRate);
  }, [
    rates.ss304Rate,
    rates.rod12mmRate,
    rates.rod16mmRate,
    rates.rod20mmRate,
    rates.ss304RoundTubeRate,
    rates.shutterRate,
    rates.fertechPoliRate,
    rates.pattaKambiRate,
  ]);

  // Item Percentage Increase / Markup
  const [priceIncreasePct, setPriceIncreasePct] = useState<number>(0);

  // Accessories
  const [accessories, setAccessories] = useState<AccessoriesSelection>({
    boxPartition: 0,
    splitPartition: 0,
    louverDesign: 0,
    checkDesign: 0,
    simpleDesign: 0,
  });

  const [quantity, setQuantity] = useState<number>(1);
  const [showLiveBreakdown, setShowLiveBreakdown] = useState<boolean>(true);
  const [isBoxPartitionMinimized, setIsBoxPartitionMinimized] = useState<boolean>(false);
  const [minimizedPartitionMaps, setMinimizedPartitionMaps] = useState<Record<string, boolean>>({});
  const [isFormCardMinimized, setIsFormCardMinimized] = useState<boolean>(false);
  const [isAccessoriesMinimized, setIsAccessoriesMinimized] = useState<boolean>(false);
  const [isPriceEditLocked, setIsPriceEditLocked] = useState<boolean>(false);

  // Floating Quick Notepad (persisted in localStorage)
  interface SavedNoteItem {
    id: string;
    title: string;
    content: string;
    updatedAt: string;
  }
  const [showNotepad, setShowNotepad] = useState<boolean>(false);
  const [showQuickCalculator, setShowQuickCalculator] = useState<boolean>(false);
  const [notepadMinimized, setNotepadMinimized] = useState<boolean>(false);
  const [notepadCopied, setNotepadCopied] = useState<boolean>(false);
  const [notepadSavedFlash, setNotepadSavedFlash] = useState<boolean>(false);
  const [showSavedNotesList, setShowSavedNotesList] = useState<boolean>(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [savedNotes, setSavedNotes] = useState<SavedNoteItem[]>(() => {
    try {
      const raw = localStorage.getItem('nsdw_calculator_saved_notes_v1');
      return raw ? (JSON.parse(raw) as SavedNoteItem[]) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('nsdw_calculator_saved_notes_v1', JSON.stringify(savedNotes));
    } catch {
      // ignore storage errors
    }
  }, [savedNotes]);
  const [notepadText, setNotepadText] = useState<string>(() => {
    try {
      return localStorage.getItem('nsdw_calculator_notepad_v1') || '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('nsdw_calculator_notepad_v1', notepadText);
    } catch {
      // ignore storage errors
    }
  }, [notepadText]);


  // Load item into form if editing
  useEffect(() => {
    if (editingItem) {
      setCategory(editingItem.category);
      if (editingItem.category === 'custom') {
        setCustomName(editingItem.title || '');
        setCustomWidth(editingItem.width || 0);
        setCustomHeight(editingItem.height || 0);
        setCustomQty(editingItem.quantity || 1);
        const bd = editingItem.breakdown as unknown as Record<string, number | undefined>;
        setCustomBasePrice(bd?.baseFramePrice ?? bd?.basePrice ?? editingItem.unitPrice ?? 0);
        setCustomMarginPct(
          editingItem.priceIncreasePercentage ??
            bd?.priceIncreasePercentage ??
            bd?.priceIncreasePct ??
            0
        );
        setCustomStagingList([]);
        setCustomSuggestOpen(false);
      }
      const isAutoCatalogTitle =
        !editingItem.title ||
        /^(KW\d+|FW\d+[A-D]?|W\d+[A-D]?|V1|V2|VF|D1|DS|MD)\b/i.test(editingItem.title.trim());
      setTitle(isAutoCatalogTitle ? '' : editingItem.title);
      setPanelCount(editingItem.panelCount);
      const varMatch = (editingItem.code || '').match(/^(?:FW|W)\d+([A-D])$/i);
      setWindowVariant(varMatch ? (varMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D') : '');
      setWidth(editingItem.width);
      setHeight(editingItem.height);
      setShutterType(editingItem.shutterType);
      if (editingItem.doorSection) setDoorSection(editingItem.doorSection);
      if (editingItem.withSill !== undefined) setWithSill(editingItem.withSill);
      if (editingItem.code.startsWith('V')) setVentCode(editingItem.code);
      if (['D1', 'DS', 'MD'].includes(editingItem.code)) setDoorCode(editingItem.code);
      setSs304Enabled(editingItem.ss304Enabled);
      setSs304Rate(editingItem.ss304Rate);
      setExtraGrillOptions(() => {
        const next = buildDefaultExtraGrillOptions(rates);
        if (editingItem.extraGrillOptions) {
          for (const meta of EXTRA_GRILL_BAR_META) {
            const incoming = editingItem.extraGrillOptions[meta.key];
            if (incoming) next[meta.key] = { ...incoming };
          }
        }
        return next;
      });
      if (editingItem.fertechPoliEnabled !== undefined) setFertechPoliEnabled(editingItem.fertechPoliEnabled);
      if (editingItem.fertechPoliRate !== undefined) setFertechPoliRate(editingItem.fertechPoliRate);
      if (editingItem.fertechPoliShutters !== undefined) setFertechPoliShutters(editingItem.fertechPoliShutters);
      if (editingItem.fertechPoliConfig) {
        setFertechHasPartition(editingItem.fertechPoliConfig.hasPartition);
        if (editingItem.fertechPoliConfig.upperHeightCm !== undefined) setFertechUpperHeight(editingItem.fertechPoliConfig.upperHeightCm);
        if (editingItem.fertechPoliConfig.lowerHeightCm !== undefined) setFertechLowerHeight(editingItem.fertechPoliConfig.lowerHeightCm);
        if (editingItem.fertechPoliConfig.columns && editingItem.fertechPoliConfig.columns.length > 0) {
          setFertechColumns(editingItem.fertechPoliConfig.columns);
        }
      }
      if (editingItem.pattaKambiEnabled !== undefined) setPattaKambiEnabled(editingItem.pattaKambiEnabled);
      if (editingItem.pattaKambiXValue !== undefined) setPattaKambiXValue(editingItem.pattaKambiXValue);
      setAccessories(editingItem.accessories);
      setQuantity(editingItem.quantity);
      const incomingPct =
        editingItem.priceIncreasePercentage ?? editingItem.breakdown?.priceIncreasePercentage;
      if (incomingPct !== undefined) {
        setPriceIncreasePct(incomingPct);
      }
    }
  }, [editingItem]);

  // Adjust defaults and auto-populate standard sizes when category changes
  const handleCategoryChange = (cat: ProductCategory) => {
    setCategory(cat);
    if (cat === 'door_frame') {
      const currentSec = doorSection || '4"x2½"';
      if (['6"x3"', '6"x4"', '7"x3"', '7"x4"', '8"x4"', '9"x4"'].includes(currentSec)) {
        setWidth(110);
      } else if (currentSec === '10"x4"') {
        setWidth(130);
      } else {
        setWidth(90);
      }
      setHeight(210);
      setPanelCount(1);
      setShutterType('without_shutter');
      setSs304Enabled(false);
      setExtraGrillOptions((prev) => {
        const next = { ...prev };
        for (const meta of EXTRA_GRILL_BAR_META) {
          next[meta.key] = { ...next[meta.key], enabled: false };
        }
        return next;
      });
    } else if (cat === 'custom') {
      setSs304Enabled(false);
      setPattaKambiEnabled(false);
      setPattaEnabled(false);
      setPattaTotalCm(0);
      setPattaX(0);
      setPattaQty('');
      setExtraGrillOptions(buildDefaultExtraGrillOptions(rates, false));
      setAccessories({
        boxPartition: 0,
        splitPartition: 0,
        louverDesign: 0,
        checkDesign: 0,
        simpleDesign: 0,
      });
      prevCustomExtrasRef.current = 0;
      setCustomBasePrice(0);
    } else if (cat === 'ventilator') {
      setWidth(60);
      setHeight(45);
      setPanelCount(1);
    } else if (cat === 'kitchen_window') {
      const currentPanels = Math.max(1, panelCount);
      if (currentPanels === 1) setWidth(60);
      else if (currentPanels === 2) setWidth(100);
      else if (currentPanels === 3) setWidth(150);
      else if (currentPanels === 4) setWidth(200);
      else setWidth(200 + (currentPanels - 4) * 50);
      setHeight(100); // Standard Kitchen Window height
      setShutterType('with_shutter');
    } else if (cat === 'french_window') {
      const currentPanels = Math.max(1, panelCount);
      if (currentPanels === 1) setWidth(60);
      else if (currentPanels === 2) setWidth(100);
      else if (currentPanels === 3) setWidth(150);
      else if (currentPanels === 4) setWidth(200);
      else setWidth(200 + (currentPanels - 4) * 50);
      setHeight(180); // Standard French Window height
      setShutterType('with_shutter');
    } else {
      // Standard Window (W series)
      const currentPanels = Math.max(1, panelCount);
      if (currentPanels === 1) setWidth(60);
      else if (currentPanels === 2) setWidth(100);
      else if (currentPanels === 3) setWidth(150);
      else if (currentPanels === 4) setWidth(200);
      else setWidth(200 + (currentPanels - 4) * 50);
      setHeight(140); // Standard Window height
      setShutterType('with_shutter');
    }
  };

  const handlePanelChange = (count: number) => {
    setPanelCount(count);
    const validOptions = getWindowVariantOptions(count);
    if (!validOptions.some((o) => o.variant === windowVariant)) {
      setWindowVariant('');
    }
    if (category !== 'door_frame' && category !== 'ventilator') {
      if (count === 1) setWidth(60);
      else if (count === 2) setWidth(100);
      else if (count === 3) setWidth(150);
      else if (count === 4) setWidth(200);
      else setWidth(200 + (count - 4) * 50);

      // Auto update standard height per category
      if (category === 'kitchen_window') setHeight(100);
      else if (category === 'french_window') setHeight(180);
      else setHeight(140);
    }
  };

  const handleDoorSectionChange = (sec: string) => {
    setDoorSection(sec);
    if (category === 'door_frame') {
      if (['6"x3"', '6"x4"', '7"x3"', '7"x4"', '8"x4"', '9"x4"'].includes(sec)) {
        setWidth(110);
        setHeight(210);
      } else if (sec === '10"x4"') {
        setWidth(130);
        setHeight(210);
      } else {
        setWidth(90);
        setHeight(210);
      }
    }
  };

  // Determine effective code for calculator input
  const supportsPartitionVariant = category === 'window' || category === 'french_window';
  const seriesPrefix: 'W' | 'FW' = category === 'french_window' ? 'FW' : 'W';
  let effectiveCode = `${seriesPrefix}${panelCount}${supportsPartitionVariant ? windowVariant : ''}`;
  if (category === 'kitchen_window') effectiveCode = `KW${panelCount}`;
  if (category === 'ventilator') effectiveCode = ventCode;
  if (category === 'door_frame') effectiveCode = doorCode;

  // Fertech Poli config object (FP01 Approved Method)
  const fertechConfig: import('../types/quotation').FertechPoliConfig = {
    enabled: fertechPoliEnabled,
    rate: fertechPoliRate,
    hasPartition: fertechHasPartition,
    columnsCount: panelCount,
    upperHeightCm: fertechUpperHeight,
    lowerHeightCm: fertechLowerHeight,
    columns: fertechColumns.length === panelCount ? fertechColumns : undefined,
    shutterCount: fertechPoliShutters,
  };

  // Auto-sync Box Partition measurement & qty whenever a Window or French Window Partition Category (W1A–W5D / FW1A–FW5D) is selected
  const activePartitionLayout =
    supportsPartitionVariant && windowVariant !== '' && panelCount >= 1 && panelCount <= 5
      ? calculateWindowPartitions(`${seriesPrefix}${panelCount}${windowVariant}`, width, height)
      : null;

  useEffect(() => {
    const AUTO_ID = 'auto-window-partition';
    let layout: ReturnType<typeof calculateWindowPartitions> | null = null;
    if (supportsPartitionVariant && windowVariant !== '' && panelCount >= 1 && panelCount <= 5) {
      layout = calculateWindowPartitions(`${seriesPrefix}${panelCount}${windowVariant}`, width, height);
    } else if (category === 'custom') {
      const m = customName.trim().toUpperCase().match(/^(FW|W)(\d+)([A-D]?)\b/);
      if (m && m[3] && Number(m[2]) >= 1 && Number(m[2]) <= 5) {
        layout = calculateWindowPartitions(`${m[1]}${m[2]}${m[3]}`, customWidth, customHeight);
      }
    }

    if (layout && layout.boxPartitionLengthCm > 0) {
      const targetLayout = layout;
      setAccessories((prev) => {
        const existing = prev.boxPartitions || [];
        const manualOnly = existing.filter((bp) => bp.id !== AUTO_ID);
        const currentAuto = existing.find((bp) => bp.id === AUTO_ID);
        if (
          currentAuto &&
          currentAuto.lengthCm === targetLayout.boxPartitionLengthCm &&
          currentAuto.qty === targetLayout.boxPartitionQty
        ) {
          return prev;
        }
        const updated = [
          {
            id: AUTO_ID,
            lengthCm: targetLayout.boxPartitionLengthCm,
            qty: targetLayout.boxPartitionQty,
          },
          ...manualOnly,
        ];
        const totalQty = updated.reduce((sum, bp) => sum + (bp.qty || 0), 0);
        return {
          ...prev,
          boxPartitions: updated,
          boxPartition: totalQty,
        };
      });
    } else {
      // Remove auto-synced partition if switched back to Standard (no variant) or other category
      setAccessories((prev) => {
        const existing = prev.boxPartitions || [];
        if (!existing.some((bp) => bp.id === AUTO_ID)) return prev;
        const remaining = existing.filter((bp) => bp.id !== AUTO_ID);
        const totalQty = remaining.reduce((sum, bp) => sum + (bp.qty || 0), 0);
        return {
          ...prev,
          boxPartitions: remaining,
          boxPartition: totalQty,
        };
      });
    }
  }, [category, windowVariant, panelCount, width, height, customName, customWidth, customHeight]);

  // Run live calculation (memoized to avoid recomputing on unrelated UI state changes)
  const liveCalculation = useMemo(
    () =>
      calculateItemPrice({
        category,
        code: effectiveCode,
        panelCount,
        width: category === 'custom' ? customWidth : width,
        height: category === 'custom' ? customHeight : height,
        shutterType,
        doorSection,
        withSill,
        ss304Enabled,
        ss304Rate,
        extraGrillOptions,
        fertechPoliEnabled,
        fertechPoliRate,
        fertechPoliShutters,
        fertechPoliConfig: fertechConfig,
        pattaKambiEnabled,
        pattaKambiXValue,
        patta:
          category !== 'custom' && pattaEnabled && pattaAmount !== 0
            ? {
                totalCm: Number(pattaTotalCm) || 0,
                xValue: Number(pattaX) || 0,
                qty: pattaQty.trim() !== '' && Number(pattaQty) > 0 ? Number(pattaQty) : 1,
                amount: pattaAmount,
              }
            : undefined,
        accessories,
        quantity,
        priceIncreasePercentage: priceIncreasePct,
        priceMaster: rates,
      }),
    [
      category,
      effectiveCode,
      panelCount,
      width,
      height,
      customWidth,
      customHeight,
      shutterType,
      doorSection,
      withSill,
      ss304Enabled,
      ss304Rate,
      extraGrillOptions,
      fertechPoliEnabled,
      fertechPoliRate,
      fertechPoliShutters,
      fertechConfig,
      pattaKambiEnabled,
      pattaKambiXValue,
      pattaEnabled,
      pattaTotalCm,
      pattaX,
      pattaQty,
      pattaAmount,
      accessories,
      quantity,
      priceIncreasePct,
      rates,
    ]
  );

  const finalResolvedCode =
    supportsPartitionVariant && windowVariant ? effectiveCode : liveCalculation.matchedCatalogCode;

  // Auto-add/sync Patta Kambi, Patta, Grills & Accessories extras directly into Custom Mode Base Price
  const customExtrasAmount = useMemo(
    () =>
      Math.round(
        (Number(liveCalculation.pattaKambiAmount) || 0) +
          (Number(liveCalculation.extraGrillTotal) || 0) +
          (Number(liveCalculation.accessoriesTotal) || 0) +
          pattaAmount
      ),
    [
      liveCalculation.pattaKambiAmount,
      liveCalculation.extraGrillTotal,
      liveCalculation.accessoriesTotal,
      pattaAmount,
    ]
  );

  useEffect(() => {
    if (category !== 'custom') {
      prevCustomExtrasRef.current = 0;
      return;
    }
    if (!customName.trim()) {
      prevCustomExtrasRef.current = customExtrasAmount;
      return;
    }
    const delta = customExtrasAmount - prevCustomExtrasRef.current;
    if (delta !== 0) {
      prevCustomExtrasRef.current = customExtrasAmount;
      setCustomBasePrice((prev) => Math.max(0, prev + delta));
    }
  }, [category, customName, customExtrasAmount]);

  // Ensure Custom Mode grill rates stay synced with Standard Catalog Price Master (never stuck at 0)
  useEffect(() => {
    if (category !== 'custom') return;
    setExtraGrillOptions((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const meta of EXTRA_GRILL_BAR_META) {
        const cur = next[meta.key];
        const masterRate = rates?.[meta.priceMasterKey] ?? meta.defaultRate;
        if (!cur?.enabled && (!cur?.rate || cur.rate === 0) && masterRate > 0) {
          next[meta.key] = { ...cur, rate: masterRate };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [category, rates]);

  // When a Standard Catalog Window/Ventilator model is active in Custom Mode and Width/Height changes,
  // auto-update Base Price to the exact Standard Catalog price for those dimensions (+ current extras).
  useEffect(() => {
    if (category !== 'custom') return;
    const trimmed = customName.trim().toUpperCase();
    const m = trimmed.match(/^(FW|KW|W|VF|V)(\d+)([A-D]?)\b/);
    if (!m) return;
    const prefix = m[1];
    const pCount = Number(m[2]) || 1;
    const code = `${prefix}${m[2]}${m[3] || ''}`;
    const cat: ProductCategory =
      prefix === 'KW'
        ? 'kitchen_window'
        : prefix === 'FW'
          ? 'french_window'
          : prefix === 'V' || prefix === 'VF'
            ? 'ventilator'
            : 'window';
    const isWithout = customName.toLowerCase().includes('without shutter');
    const calc = calculateItemPrice({
      category: cat,
      code,
      panelCount: pCount,
      width: customWidth,
      height: customHeight,
      shutterType: isWithout ? 'without_shutter' : 'with_shutter',
      ss304Enabled: false,
      ss304Rate: 0,
      fertechPoliEnabled: false,
      fertechPoliRate: 0,
      fertechPoliShutters: 0,
      pattaKambiEnabled: false,
      pattaKambiXValue: 0,
      accessories: {
        boxPartition: 0,
        splitPartition: 0,
        louverDesign: 0,
        checkDesign: 0,
        simpleDesign: 0,
      },
      quantity: 1,
      priceIncreasePercentage: 0,
      priceMaster: rates,
    });
    const catalogBase = Math.round(calc.finalUnitPrice || 0);
    if (catalogBase > 0) {
      prevCustomExtrasRef.current = customExtrasAmount;
      setCustomBasePrice(catalogBase + customExtrasAmount);
    }
  }, [category, customName, customWidth, customHeight, rates]);

  const autoFormattedTitle = formatStandardCatalogProductTitle({
    category,
    code: finalResolvedCode,
    panelCount,
    shutterType,
    doorSection,
    withSill,
  });

  const saveItemToQuote = (shouldResetAll = false) => {
    const defaultTitle = title.trim() || autoFormattedTitle;

    onAddItem({
      category,
      code: finalResolvedCode,
      title: defaultTitle,
      panelCount,
      width,
      height,
      shutterType,
      doorSection: category === 'door_frame' ? doorSection : undefined,
      withSill: category === 'door_frame' ? withSill : undefined,
      ss304Enabled,
      ss304Rate,
      extraGrillOptions,
      fertechPoliEnabled,
      fertechPoliRate,
      fertechPoliShutters,
      fertechPoliConfig: fertechConfig,
      pattaKambiEnabled,
      pattaKambiXValue,
      pattaEnabled,
      pattaTotalCm,
      pattaX,
      pattaQty,
      pattaAmount,
      accessories,
      quantity,
      priceIncreasePercentage: priceIncreasePct,
      breakdown: liveCalculation,
      unitPrice: liveCalculation.finalUnitPrice,
      totalPrice: liveCalculation.totalPrice,
    });

    if (shouldResetAll) {
      setTitle('');
      setQuantity(1);
      setPriceIncreasePct(0);
      setSs304Enabled(false);
      setExtraGrillOptions((prev) => {
        const next = { ...prev };
        for (const meta of EXTRA_GRILL_BAR_META) {
          next[meta.key] = { ...next[meta.key], enabled: false };
        }
        return next;
      });
      setFertechPoliEnabled(false);
      setFertechHasPartition(false);
      setFertechColumns([]);
      setPattaKambiEnabled(false);
      setPattaEnabled(false);
      setPattaTotalCm(0);
      setPattaX(0);
      setPattaQty('');
      setAccessories({
        boxPartition: 0,
        splitPartition: 0,
        louverDesign: 0,
        checkDesign: 0,
        simpleDesign: 0,
      });
      if (onCancelEdit && editingItem) {
        onCancelEdit();
      }
    } else if (!editingItem) {
      setTitle('');
    }
  };

  const handleAddOrUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    saveItemToQuote(false);
  };

  const handleSaveAndNew = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    saveItemToQuote(true);
  };

  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyText = async () => {
    const lines: string[] = [];
    const itemTitle = title.trim() || `${effectiveCode} ${category.replace(/_/g, ' ').toUpperCase()}`;
    lines.push(`*NATIONAL STEEL DOORS & WINDOWS*`);
    lines.push(`Item: ${itemTitle}`);
    lines.push(`Category: ${category.replace(/_/g, ' ').toUpperCase()} | Model: ${effectiveCode}`);
    lines.push(`Dimensions: ${width} cm (W) × ${height} cm (H) | Patta Kambi: ${liveCalculation.pattaKambiSqft} SQ.FT`);
    lines.push(`Specification: ${shutterType === 'with_shutter' ? 'With Shutter (W02W)' : 'Without Shutter (W02)'}`);
    if (category === 'door_frame') {
      lines.push(`Door Frame Section: ${doorSection} | Sill: ${withSill ? 'With Sill' : 'Without Sill'}`);
    }
    lines.push(`Quantity: ${quantity} Unit(s)`);
    lines.push(``);
    lines.push(`*PRICE BREAKDOWN:*`);
    lines.push(`• Base Model [${liveCalculation.matchedCatalogCode}]: ₹${liveCalculation.basePrice.toLocaleString('en-IN')}`);

    if (liveCalculation.heightAdjTotal !== 0) {
      lines.push(`• Height Adjustment (${liveCalculation.heightDiff > 0 ? '+' : ''}${liveCalculation.heightDiff} cm @ ₹${liveCalculation.heightAdjStepRate}/10cm): ${liveCalculation.heightAdjTotal >= 0 ? '+' : '-'}₹${Math.abs(liveCalculation.heightAdjTotal).toLocaleString('en-IN')}`);
    }
    if (liveCalculation.widthAdjTotal !== 0) {
      lines.push(`• Width Adjustment (${liveCalculation.widthDiff > 0 ? '+' : ''}${liveCalculation.widthDiff} cm @ ₹${liveCalculation.widthAdjStepRate}/10cm): ${liveCalculation.widthAdjTotal >= 0 ? '+' : '-'}₹${Math.abs(liveCalculation.widthAdjTotal).toLocaleString('en-IN')}`);
    }
    if (liveCalculation.doorFrameAdjTotal && liveCalculation.doorFrameAdjTotal !== 0) {
      lines.push(`• Door Frame Section Upgrade: +₹${liveCalculation.doorFrameAdjTotal.toLocaleString('en-IN')}`);
    }
    if (liveCalculation.fertechPoliEnabled && liveCalculation.fertechPoliTotal) {
      const pDetails = liveCalculation.fertechPoliDetails;
      if (pDetails?.hasPartition) {
        lines.push(`• Custom Polipipe (Partitioned - ${pDetails.sectionsCount} Sections): ${liveCalculation.fertechPoliRunningLength?.toFixed(1)} cm (+₹${liveCalculation.fertechPoliTotal.toLocaleString('en-IN')})`);
      } else {
        lines.push(`• Custom Polipipe (${liveCalculation.fertechPoliShutters} Shutter): ${liveCalculation.fertechPoliRunningLength?.toFixed(1)} cm (+₹${liveCalculation.fertechPoliTotal.toLocaleString('en-IN')})`);
      }
    }
    if (liveCalculation.ss304Enabled) {
      lines.push(`• SS304 Square Tube: ${liveCalculation.ss304Rungs} Rungs (+₹${liveCalculation.ss304Total.toLocaleString('en-IN')})`);
    }
    if (liveCalculation.extraGrillBreakdowns) {
      for (const g of liveCalculation.extraGrillBreakdowns) {
        lines.push(`• ${g.label}: ${g.rungs} Rungs (+₹${g.total.toLocaleString('en-IN')})`);
      }
    }
    if (liveCalculation.pattaKambiEnabled && liveCalculation.pattaKambiCost) {
      lines.push(`• Patta Kambi: ${liveCalculation.pattaKambiCost.sqft} SQ.FT @ ₹${liveCalculation.pattaKambiCost.xValue}/sqft (+₹${liveCalculation.pattaKambiCost.amount})`);
    }
    if (liveCalculation.accessoriesList && liveCalculation.accessoriesList.length > 0) {
      const accStrs = liveCalculation.accessoriesList.map((a) => `${a.name}: ₹${a.total.toLocaleString('en-IN')}`).join(', ');
      lines.push(`• Accessories: ${accStrs} (+₹${liveCalculation.accessoriesTotal.toLocaleString('en-IN')})`);
    }
    if (liveCalculation.priceIncreasePercentage > 0) {
      lines.push(`• Margin / Markup (+${liveCalculation.priceIncreasePercentage}%): +₹${liveCalculation.priceIncreaseAmount.toLocaleString('en-IN')}`);
    }
    lines.push(`----------------------------------------`);
    lines.push(`Unit Price: ₹${liveCalculation.finalUnitPrice.toLocaleString('en-IN')}`);
    lines.push(`Total Amount (${quantity} Qty): ₹${liveCalculation.totalPrice.toLocaleString('en-IN')}`);

    const textToCopy = lines.join('\n');

    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
        success = true;
      }
    } catch (e) {
      console.warn('Clipboard API error, trying fallback', e);
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.left = '-999999px';
        textarea.style.top = '-999999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        success = document.execCommand('copy');
        textarea.remove();
      } catch (err) {
        console.error('Copy fallback failed', err);
      }
    }

    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  type StandardAccessoryKey = 'splitPartition' | 'louverDesign' | 'checkDesign' | 'simpleDesign' | 'boxPartition';

  const adjustAccessoryQty = (
    list: import('../types/quotation').BoxPartitionItem[],
    targetId: string,
    delta: number
  ) =>
    list
      .map((item) => {
        if (item.id !== targetId) return item;
        const newQty = item.qty + delta;
        if (newQty <= 0) return { ...item, qty: 0 };
        if (item.id === 'auto-window-partition') {
          const totalCm = Math.round(item.lengthCm * item.qty);
          const dividedLen = Math.round((totalCm / newQty) * 100) / 100;
          return { ...item, qty: newQty, lengthCm: dividedLen };
        }
        return { ...item, qty: newQty };
      })
      .filter((item) => item.qty > 0);

  const handleSwapDimensions = () => {
    if (category === 'custom') {
      setCustomWidth(customHeight);
      setCustomHeight(customWidth);
    } else {
      setWidth(height);
      setHeight(width);
    }
  };

  const renderPattaCard = () => (
    <div className="bg-slate-950/70 p-3.5 rounded-xl border border-amber-900/40 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-amber-400" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-200">
                PATTA
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/60 text-amber-300 font-mono font-bold text-[11px]">
                (Total CM ÷ 600) × X
              </span>
              {pattaEnabled && pattaAmount !== 0 && (
                <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 font-mono font-bold text-[11px]">
                  +₹{pattaAmount.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
              Qty optional (defaults to 1 if empty)
            </span>
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={pattaEnabled}
            onChange={(e) => setPattaEnabled(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
        </label>
      </div>
      {pattaEnabled && (
        <div className="pt-2.5 border-t border-slate-800 space-y-2.5">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Total CM</label>
              <NumericInput
                type="number"
                min={0}
                step="1"
                value={pattaTotalCm || ''}
                placeholder="0"
                onChange={(e) => setPattaTotalCm(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">X (Rate ₹)</label>
              <NumericInput
                type="number"
                step="1"
                value={pattaX || ''}
                placeholder="0"
                onChange={(e) => setPattaX(parseFloat(e.target.value) || 0)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Qty (Optional)</label>
              <NumericInput
                type="number"
                min={1}
                step="1"
                value={pattaQty}
                placeholder="1"
                onChange={(e) => setPattaQty(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 font-mono font-bold"
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800">
            <span className="text-slate-400 font-mono">
              ({pattaTotalCm || 0} ÷ 600) × ₹{pattaX || 0}
              {pattaQty.trim() !== '' && Number(pattaQty) > 0
                ? ` × ${Number(pattaQty)} Qty`
                : ' × 1'}
            </span>
            <span className="font-bold text-amber-400 font-mono">
              +₹{pattaAmount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  // Live Keyboard Shortcuts for Standard Catalog Configurator
  const shortcutHandlersRef = useRef({
    saveItemToQuote,
    handleCopyText,
    handlePanelChange,
    handleSwapDimensions,
    setWindowVariant,
    setShutterType,
    setPattaKambiEnabled,
    setFertechPoliEnabled,
    panelCount,
    supportsPartitionVariant,
    showShortcutsModal,
  });
  shortcutHandlersRef.current = {
    saveItemToQuote,
    handleCopyText,
    handlePanelChange,
    handleSwapDimensions,
    setWindowVariant,
    setShutterType,
    setPattaKambiEnabled,
    setFertechPoliEnabled,
    panelCount,
    supportsPartitionVariant,
    showShortcutsModal,
  };

  useEffect(() => {
    let cfg = loadShortcutsConfig();
    const syncCfg = () => {
      cfg = loadShortcutsConfig();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const h = shortcutHandlersRef.current;
      if (!cfg.enabled || h.showShortcutsModal) return;

      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      const hasModifier = e.metaKey || e.ctrlKey || e.altKey;
      if (isTextInput && !hasModifier) return;

      const b = cfg.bindings;
      if (matchesShortcut(e, b.addToQuote)) {
        e.preventDefault();
        h.saveItemToQuote(false);
      } else if (matchesShortcut(e, b.saveAndNew)) {
        e.preventDefault();
        h.saveItemToQuote(true);
      } else if (matchesShortcut(e, b.copyPriceText)) {
        e.preventDefault();
        void h.handleCopyText();
      } else if (matchesShortcut(e, b.focusWidth)) {
        e.preventDefault();
        widthInputRef.current?.focus();
        widthInputRef.current?.select();
      } else if (matchesShortcut(e, b.focusHeight)) {
        e.preventDefault();
        heightInputRef.current?.focus();
        heightInputRef.current?.select();
      } else if (matchesShortcut(e, b.swapDimensions)) {
        e.preventDefault();
        h.handleSwapDimensions();
      } else if (matchesShortcut(e, b.focusQty)) {
        e.preventDefault();
        qtyInputRef.current?.focus();
        qtyInputRef.current?.select();
      } else if (matchesShortcut(e, b.panel1)) {
        e.preventDefault();
        h.handlePanelChange(1);
      } else if (matchesShortcut(e, b.panel2)) {
        e.preventDefault();
        h.handlePanelChange(2);
      } else if (matchesShortcut(e, b.panel3)) {
        e.preventDefault();
        h.handlePanelChange(3);
      } else if (matchesShortcut(e, b.panel4)) {
        e.preventDefault();
        h.handlePanelChange(4);
      } else if (matchesShortcut(e, b.panel5)) {
        e.preventDefault();
        h.handlePanelChange(5);
      } else if (h.supportsPartitionVariant && matchesShortcut(e, b.variantStandard)) {
        e.preventDefault();
        h.setWindowVariant('');
      } else if (h.supportsPartitionVariant && matchesShortcut(e, b.variantA)) {
        e.preventDefault();
        if (getWindowVariantOptions(h.panelCount).some((o) => o.variant === 'A')) h.setWindowVariant('A');
      } else if (h.supportsPartitionVariant && matchesShortcut(e, b.variantB)) {
        e.preventDefault();
        if (getWindowVariantOptions(h.panelCount).some((o) => o.variant === 'B')) h.setWindowVariant('B');
      } else if (h.supportsPartitionVariant && matchesShortcut(e, b.variantC)) {
        e.preventDefault();
        if (getWindowVariantOptions(h.panelCount).some((o) => o.variant === 'C')) h.setWindowVariant('C');
      } else if (h.supportsPartitionVariant && matchesShortcut(e, b.variantD)) {
        e.preventDefault();
        if (getWindowVariantOptions(h.panelCount).some((o) => o.variant === 'D')) h.setWindowVariant('D');
      } else if (matchesShortcut(e, b.toggleShutter)) {
        e.preventDefault();
        h.setShutterType((prev) => (prev === 'with_shutter' ? 'without_shutter' : 'with_shutter'));
      } else if (matchesShortcut(e, b.togglePattaKambi)) {
        e.preventDefault();
        h.setPattaKambiEnabled((prev) => !prev);
      } else if (matchesShortcut(e, b.toggleFertech)) {
        e.preventDefault();
        h.setFertechPoliEnabled((prev) => !prev);
      }
    };

    window.addEventListener(SHORTCUTS_EVENT, syncCfg);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(SHORTCUTS_EVENT, syncCfg);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleAccessoryQtyChange = (key: StandardAccessoryKey, delta: number) => {
    setAccessories((prev) => ({
      ...prev,
      [key]: Math.max(0, ((prev[key] as number) || 0) + delta),
    }));
  };

  const handleAccessoryRateChange = (key: keyof import('../types/quotation').CustomAccessoryRates, val: number) => {
    setAccessories((prev) => ({
      ...prev,
      customRates: {
        ...prev.customRates,
        [key]: Math.max(0, val),
      },
    }));
  };

  const accessoryRateKeys: Record<string, { key: keyof import('../types/quotation').CustomAccessoryRates; default: number }> = {
    splitPartition: { key: 'splitPartitionRate', default: 400 },
    louverDesign: { key: 'louverDesignRate', default: 550 },
    checkDesign: { key: 'checkDesignRate', default: 450 },
    simpleDesign: { key: 'simpleDesignRate', default: 200 },
  };

  return (
    <div className="no-print glass-card rounded-2xl p-3.5 sm:p-7 mb-6 sm:mb-8 shadow-2xl border border-indigo-900/40 text-left">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20">
            <Sliders className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white m-0">
              {editingItem ? 'Edit Line Item Configuration' : 'Item Price Configurator'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Select model, dimensions, shutter series & custom accessories with live Rule 11 pricing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {editingItem && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20"
            >
              Cancel Editing
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQuickCalculator((prev) => !prev)}
            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all ${
              showQuickCalculator
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-emerald-950/60 text-emerald-300 hover:text-white hover:bg-emerald-900/70 border-emerald-700/50'
            }`}
            title="Open Quick Calculator"
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>Calculator</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowNotepad((prev) => !prev);
              setNotepadMinimized(false);
            }}
            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all ${
              showNotepad
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-amber-950/60 text-amber-300 hover:text-white hover:bg-amber-900/70 border-amber-700/50'
            }`}
            title="Open Quick Notepad for rough notes"
          >
            <StickyNote className="h-3.5 w-3.5" />
            <span>Notepad</span>
            {notepadText.trim().length > 0 && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-cyan-950/70 text-cyan-300 hover:text-white hover:bg-cyan-900 border border-cyan-700/60 flex items-center gap-1.5 transition-all"
            title="View & customize keyboard shortcuts"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Shortcut Keys</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFormCardMinimized(!isFormCardMinimized)}
            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 flex items-center gap-1.5 transition-all"
            title={isFormCardMinimized ? 'Expand Form' : 'Minimize Form'}
          >
            {isFormCardMinimized ? (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-cyan-400" />
                <span>Expand Form</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-indigo-400" />
                <span>Minimize</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!isFormCardMinimized && (
        <form onSubmit={handleAddOrUpdate} className="mt-4 sm:mt-5 space-y-4 sm:space-y-6">
          {/* Category Tabs */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              1. Select Product Category
            </label>
            <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-none sm:grid sm:grid-cols-6">
              {[
                { id: 'window', label: 'Standard Window', code: 'W Series' },
                { id: 'kitchen_window', label: 'Kitchen Window', code: 'KW Series' },
                { id: 'french_window', label: 'French Window', code: 'FW Series' },
                { id: 'ventilator', label: 'Ventilator', code: 'V / VF Series' },
                { id: 'door_frame', label: 'Door Frame', code: 'D / DS / MD' },
                { id: 'custom', label: 'CUSTOM MODE', code: 'Custom Items' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id as ProductCategory)}
                  className={`flex flex-col items-center justify-center rounded-xl p-2.5 sm:p-3 text-center transition-all min-w-[105px] sm:min-w-0 shrink-0 sm:shrink ${category === cat.id
                    ? 'bg-gradient-to-br from-indigo-600 to-cyan-600 text-white shadow-lg shadow-indigo-500/25 ring-2 ring-cyan-400'
                    : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
                    }`}
                >
                  <span className="text-xs font-bold leading-tight">{cat.label}</span>
                  <span className="text-[10px] opacity-75 font-mono mt-0.5">{cat.code}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CUSTOM MODE INDEPENDENT ENTRY */}
          {category === 'custom' && (
            <div className="space-y-4 rounded-2xl bg-slate-900/75 border border-cyan-500/30 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-cyan-300 m-0">
                    CUSTOM MODE — Independent Custom Item Entry
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 mb-0">
                    Manually type product name (e.g. Door Set), width, height, quantity, base price and margin %.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: 'Door Set (90×210)', name: 'Door Set', w: 90, h: 210 },
                    { label: 'Door Set (100×210)', name: 'Door Set', w: 100, h: 210 },
                    { label: 'Door Set (110×210)', name: 'Door Set', w: 110, h: 210 },
                    { label: 'Door Set (120×210)', name: 'Door Set', w: 120, h: 210 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setCustomName(preset.name);
                        setCustomWidth(preset.w);
                        setCustomHeight(preset.h);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold font-mono transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    {customStagingList.length} Queued
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4 relative">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onFocus={() => setCustomSuggestOpen(true)}
                    onBlur={() => window.setTimeout(() => setCustomSuggestOpen(false), 180)}
                    onChange={(e) => {
                      setCustomName(e.target.value);
                      setCustomSuggestOpen(true);
                    }}
                    placeholder="e.g. Door Set, DCW, SD, BFW, FW, CW, FGW..."
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                  {customSuggestOpen && filteredDoorSetSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-56 overflow-y-auto rounded-xl bg-slate-950 border border-cyan-500/40 shadow-2xl divide-y divide-slate-800/80">
                      {filteredDoorSetSuggestions.map((item, idx) => (
                        <button
                          key={`${item.code}-${item.name}-${idx}`}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setCustomName(item.name);
                            setCustomWidth(item.width);
                            setCustomHeight(item.height);
                            setCustomBasePrice((Number(item.basePrice) || 0) + customExtrasAmount);
                            setCustomSuggestOpen(false);
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-cyan-950/60 flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {item.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {item.width} × {item.height} cm
                            </div>
                          </div>
                          <span className="text-xs font-mono font-extrabold text-emerald-400 shrink-0">
                            ₹{(Number(item.basePrice) || 0).toLocaleString('en-IN')}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-semibold text-slate-300">
                      Width (cm)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomWidth(customHeight);
                        setCustomHeight(customWidth);
                      }}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950/70 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold transition-colors"
                      title="Swap Width ↔ Height (Alt+X)"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                      <span>Swap</span>
                    </button>
                  </div>
                  <NumericInput
                    type="number"
                    min={0}
                    placeholder="0"
                    value={customWidth === 0 ? '' : customWidth}
                    onChange={(e) => setCustomWidth(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs font-mono text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Height (cm)
                  </label>
                  <NumericInput
                    type="number"
                    min={0}
                    placeholder="0"
                    value={customHeight === 0 ? '' : customHeight}
                    onChange={(e) => setCustomHeight(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs font-mono text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Qty
                  </label>
                  <NumericInput
                    type="number"
                    min={1}
                    value={customQty}
                    onChange={(e) => setCustomQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2.5 text-xs font-mono text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Base Price (₹)
                  </label>
                  <NumericInput
                    type="number"
                    min={0}
                    placeholder="0"
                    value={customBasePrice === 0 ? '' : customBasePrice}
                    onChange={(e) => setCustomBasePrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs font-mono text-emerald-300 font-bold focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-1">
                  <button
                    type="button"
                    disabled={!customName.trim()}
                    onClick={() => {
                      if (!customName.trim()) return;
                      setCustomStagingList((prev) => [
                        ...prev,
                        {
                          id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          name: customName.trim(),
                          width: customWidth,
                          height: customHeight,
                          quantity: customQty,
                          basePrice: customBasePrice,
                          marginPct: customMarginPct,
                          accessories: { ...accessories },
                          extraGrillOptions: { ...extraGrillOptions },
                          pattaKambiEnabled,
                          pattaKambiXValue,
                          pattaKambiAmount: pattaKambiEnabled ? liveCalculation.pattaKambiAmount : 0,
                          pattaKambiSqft: pattaKambiEnabled ? liveCalculation.pattaKambiSqft : 0,
                          pattaKambiCost: pattaKambiEnabled ? liveCalculation.pattaKambiCost : undefined,
                          accessoriesList: [
                            ...(liveCalculation.accessoriesList || []),
                            ...(pattaEnabled && pattaAmount > 0
                              ? [
                                  {
                                    id: 'patta',
                                    name: `Patta (${pattaTotalCm} cm ÷ 600 × ₹${pattaX}${
                                      pattaQty.trim() !== '' && Number(pattaQty) > 0
                                        ? ` × ${Number(pattaQty)} Qty`
                                        : ''
                                    })`,
                                    qty:
                                      pattaQty.trim() !== '' && Number(pattaQty) > 0
                                        ? Number(pattaQty)
                                        : 1,
                                    unitPrice: Math.round(((Number(pattaTotalCm) || 0) / 600) * (Number(pattaX) || 0)),
                                    total: pattaAmount,
                                  },
                                ]
                              : []),
                          ],
                          accessoriesTotal: (liveCalculation.accessoriesTotal || 0) + pattaAmount,
                          extraGrillBreakdowns: liveCalculation.extraGrillBreakdowns ? [...liveCalculation.extraGrillBreakdowns] : undefined,
                          extraGrillTotal: liveCalculation.extraGrillTotal || 0,
                          pattaEnabled,
                          pattaTotalCm,
                          pattaX,
                          pattaQty,
                          pattaAmount,
                        },
                      ]);
                      setCustomName('');
                      setCustomQty(1);
                      setCustomBasePrice(0);
                      prevCustomExtrasRef.current = 0;
                      setPattaKambiEnabled(false);
                      setPattaEnabled(false);
                      setPattaTotalCm(0);
                      setPattaX(0);
                      setPattaQty('');
                      setExtraGrillOptions(buildDefaultExtraGrillOptions(rates, false));
                      setAccessories({
                        boxPartition: 0,
                        splitPartition: 0,
                        louverDesign: 0,
                        checkDesign: 0,
                        simpleDesign: 0,
                      });
                    }}
                    className="w-full py-2.5 px-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white text-xs font-extrabold transition-colors"
                    title="Add to custom products list"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Window Partition Category inside Custom Mode */}
              {(() => {
                const codeMatch = customName.trim().toUpperCase().match(/^(FW|W)(\d+)([A-D]?)\b/);
                const cSeries: 'W' | 'FW' = codeMatch?.[1] === 'FW' ? 'FW' : 'W';
                const cPanels = codeMatch ? Math.min(5, Math.max(1, Number(codeMatch[2]) || 2)) : 2;
                const cVariant = (codeMatch?.[3] || '') as '' | 'A' | 'B' | 'C' | 'D';
                const activeCode = `${cSeries}${cPanels}${cVariant}`;
                const cLayout =
                  cVariant !== ''
                    ? calculateWindowPartitions(activeCode, customWidth, customHeight)
                    : null;
                const AUTO_ID = 'auto-window-partition';
                return (
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                      <span>
                        {cSeries === 'FW' ? 'French Window Partition Category' : 'Window Partition Category'}
                      </span>
                      <span className="text-cyan-300 font-mono font-bold">{activeCode}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {getWindowVariantOptions(cPanels, cSeries).map((opt) => {
                        const isAct = cVariant === opt.variant && Boolean(codeMatch);
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            onClick={() => {
                              const isWithout = customName.toLowerCase().includes('without shutter');
                              const nextTitle = formatStandardCatalogProductTitle({
                                category: cSeries === 'FW' ? 'french_window' : 'window',
                                code: opt.code,
                                panelCount: cPanels,
                                shutterType: isWithout ? 'without_shutter' : 'with_shutter',
                              });
                              setCustomName(nextTitle);
                              const layout =
                                opt.variant !== ''
                                  ? calculateWindowPartitions(opt.code, customWidth, customHeight)
                                  : null;
                              setAccessories((prev) => {
                                const manualOnly = (prev.boxPartitions || []).filter((bp) => bp.id !== AUTO_ID);
                                const updated =
                                  layout && layout.boxPartitionLengthCm > 0
                                    ? [
                                        {
                                          id: AUTO_ID,
                                          lengthCm: layout.boxPartitionLengthCm,
                                          qty: layout.boxPartitionQty,
                                        },
                                        ...manualOnly,
                                      ]
                                    : manualOnly;
                                return {
                                  ...prev,
                                  boxPartitions: updated,
                                  boxPartition: updated.reduce((s, p) => s + p.qty, 0),
                                };
                              });
                            }}
                            className={`px-2.5 py-2 rounded-lg text-left transition-all border ${
                              isAct
                                ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-sm shadow-cyan-500/10'
                                : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className={`text-xs font-extrabold font-mono ${isAct ? 'text-cyan-300' : 'text-white'}`}>
                              {opt.code}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {opt.shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {cLayout && cLayout.boxPartitionLengthCm > 0 && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-[10.5px] text-amber-200 font-mono">
                        Auto Box Partition: <strong>{cLayout.boxPartitionLengthCm} cm × {cLayout.boxPartitionQty} qty</strong>
                      </div>
                    )}

                    {/* Shutter Specification (W02 Without Shutter / W02W With Shutter) */}
                    <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400">Shutter Specification</div>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { val: 'without_shutter' as const, label: 'W02 (Without Shutter)' },
                          { val: 'with_shutter' as const, label: 'W02W (With Shutter)' },
                        ]).map((opt) => {
                          const isWithoutName = customName.toLowerCase().includes('without shutter');
                          const isAct =
                            opt.val === 'without_shutter'
                              ? isWithoutName || (!customName.toLowerCase().includes('with shutter') && shutterType === 'without_shutter')
                              : !isWithoutName && (customName.toLowerCase().includes('with shutter') || shutterType === 'with_shutter');
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => {
                                setShutterType(opt.val);
                                const m = customName.trim().toUpperCase().match(/^(FW|KW|W|VF|V)(\d+)([A-D]?)\b/);
                                if (m) {
                                  const prefix = m[1];
                                  const pCount = Number(m[2]) || 1;
                                  const code = `${prefix}${m[2]}${m[3] || ''}`;
                                  const cat: ProductCategory =
                                    prefix === 'KW'
                                      ? 'kitchen_window'
                                      : prefix === 'FW'
                                        ? 'french_window'
                                        : prefix === 'V' || prefix === 'VF'
                                          ? 'ventilator'
                                          : 'window';
                                  const nextTitle = formatStandardCatalogProductTitle({
                                    category: cat,
                                    code,
                                    panelCount: pCount,
                                    shutterType: opt.val,
                                  });
                                  setCustomName(nextTitle);
                                }
                              }}
                              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                                isAct
                                  ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-500/10'
                                  : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Item Price Percentage Increase / Margin (%) for Custom Mode */}
              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-200">
                      Item Price Percentage Increase / Margin (%)
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Formula: Base ÷ (100 - X) × 100
                    </div>
                  </div>
                  <div className="text-xs font-mono font-extrabold text-emerald-400">
                    Unit Price: ₹{computeCustomFinalUnitPrice(customBasePrice, customMarginPct).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 5, 10, 15, 20, 25, 30].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setCustomMarginPct(pct)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        customMarginPct === pct
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {pct === 0 ? '0%' : `+${pct}%`}
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <span className="text-xs text-slate-400">+</span>
                    <NumericInput
                      type="number"
                      min={0}
                      max={99}
                      value={customMarginPct}
                      onChange={(e) =>
                        setCustomMarginPct(Math.min(99, Math.max(0, Number(e.target.value) || 0)))
                      }
                      className="w-16 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs font-mono text-emerald-300 text-center focus:border-emerald-500 focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">%</span>
                  </div>
                </div>
              </div>

              {/* Custom Mode Full Extras: Patta Kambi, 6 Grill Categories & Accessories Catalog */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left: Patta Kambi + 1. SQUARE ROD .. 6. SS 304 ROUND PIPE */}
                <div className="space-y-2.5">
                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-cyan-900/40 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Ruler className="h-4 w-4 text-cyan-400" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              Patta Kambi (Square Feet)
                            </span>
                            <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/60 text-cyan-300 font-mono font-bold text-[11px]">
                              {pattaKambiSqft(customWidth, customHeight).toFixed(2)} SQ.FT
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                            ({customWidth} × {customHeight}) ÷ 929.0304 = {pattaKambiSqft(customWidth, customHeight).toFixed(2)} SQ.FT
                          </span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pattaKambiEnabled}
                          onChange={(e) => setPattaKambiEnabled(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                      </label>
                    </div>
                    {pattaKambiEnabled && (
                      <div className="pt-2.5 border-t border-slate-800 grid grid-cols-2 gap-3 items-center">
                        <div>
                          <label className="block text-[10px] text-slate-400">xValue Rate (₹ / SQ.FT)</label>
                          <NumericInput
                            type="number"
                            min={0}
                            step="1"
                            value={pattaKambiXValue}
                            onChange={(e) => setPattaKambiXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold"
                          />
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">
                            Calculated Patta Kambi ({liveCalculation.pattaKambiCost?.sqft} SQ.FT × ₹{pattaKambiXValue})
                          </div>
                          <div className="text-xs font-bold text-cyan-400 font-mono">
                            +₹{liveCalculation.pattaKambiCost?.amount}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PATTA: Amount = (Total CM / 600) × X, Qty Optional */}
                  {renderPattaCard()}

                  {GRILL_BAR_CATEGORIES.map((cat) => {
                    const enabledItems = cat.items.filter((item) => extraGrillOptions[item.key]?.enabled);
                    return (
                      <div
                        key={cat.id}
                        className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-emerald-400" />
                            <span className="text-xs font-bold tracking-wide text-slate-200">
                              {cat.title}
                            </span>
                          </div>
                          {enabledItems.length > 0 && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              {enabledItems.length} Selected
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {cat.items.map((item) => {
                            const isSelected = Boolean(extraGrillOptions[item.key]?.enabled);
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => {
                                  setSs304Enabled(false);
                                  setExtraGrillOptions((prev) => {
                                    const cur = prev[item.key];
                                    const willEnable = !cur?.enabled;
                                    const masterRate = rates?.[item.priceMasterKey] ?? item.defaultRate;
                                    return {
                                      ...prev,
                                      [item.key]: {
                                        ...cur,
                                        enabled: willEnable,
                                        rate: !cur?.rate || cur.rate === 0 ? masterRate : cur.rate,
                                      },
                                    };
                                  });
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                                  isSelected
                                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-500/10'
                                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                                }`}
                              >
                                <span>{isSelected ? '✓' : '+'}</span>
                                <span>{item.sizeLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                        {enabledItems.length > 0 && (
                          <div className="pt-2.5 border-t border-slate-800 space-y-2">
                            {enabledItems.map((item) => {
                              const sel = extraGrillOptions[item.key];
                              const calcItem = liveCalculation.extraGrillBreakdowns?.find((g) => g.key === item.key);
                              return (
                                <div
                                  key={item.key}
                                  className="grid grid-cols-2 gap-3 items-center bg-slate-900/70 p-2.5 rounded-lg border border-slate-800"
                                >
                                  <div>
                                    <label className="block text-[10px] font-semibold text-slate-300 mb-1">
                                      {item.label} — Y-Rate (₹ / Unit)
                                    </label>
                                    <NumericInput
                                      type="number"
                                      value={sel.rate}
                                      onChange={(e) =>
                                        setExtraGrillOptions((prev) => ({
                                          ...prev,
                                          [item.key]: { ...prev[item.key], rate: Number(e.target.value) },
                                        }))
                                      }
                                      className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-300 font-mono"
                                    />
                                  </div>
                                  <div className="text-right">
                                    <div className="text-[10px] text-slate-400">Calculated {item.label}</div>
                                    <div className="text-xs font-bold text-emerald-400 font-mono">
                                      ₹{(calcItem?.total ?? 0).toLocaleString('en-IN')}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Right: Accessories Catalog */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-300">Accessories Catalog</span>
                      {liveCalculation.accessoriesTotal > 0 && (
                        <span className="text-[10px] font-mono font-bold text-cyan-300 px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-800">
                          Total: ₹{liveCalculation.accessoriesTotal.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPriceEditLocked(!isPriceEditLocked)}
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition-all ${
                        isPriceEditLocked
                          ? 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {isPriceEditLocked ? (
                        <>
                          <Lock className="h-3 w-3 text-slate-400" />
                          <span>Edit Rates</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3 w-3 text-amber-400" />
                          <span>Lock Rates</span>
                        </>
                      )}
                    </button>
                  </div>

                  {(
                    [
                      { id: 'boxPartition', label: 'Box Partition', listKey: 'boxPartitions', qtyKey: 'boxPartition', rateKey: 'boxPartitionRatePerCm' },
                      { id: 'splitPartition', label: 'Split Partition', listKey: 'splitPartitions', qtyKey: 'splitPartition', rateKey: 'splitPartitionRatePerCm' },
                      { id: 'louverDesign', label: 'Louver Design', listKey: 'louverDesigns', qtyKey: 'louverDesign', rateKey: 'louverDesignRatePerCm' },
                      { id: 'checkDesign', label: 'Check Design', listKey: 'checkDesigns', qtyKey: 'checkDesign', rateKey: 'checkDesignRatePerCm' },
                      { id: 'simpleDesign', label: 'Simple Design', listKey: 'simpleDesigns', qtyKey: 'simpleDesign', rateKey: 'simpleDesignRatePerCm' },
                    ] as const
                  ).map((cfg) => {
                    const entries = (accessories[cfg.listKey] as import('../types/quotation').BoxPartitionItem[] | undefined) || [];
                    const ratePerCm =
                      (accessories.customRates?.[cfg.rateKey] as number | undefined) ??
                      accessories.customRates?.boxPartitionRatePerCm ??
                      12;
                    const updateEntries = (updated: import('../types/quotation').BoxPartitionItem[]) => {
                      const totalQty = updated.reduce((s, p) => s + p.qty, 0);
                      setAccessories((prev) => ({
                        ...prev,
                        [cfg.listKey]: updated,
                        [cfg.qtyKey]: totalQty,
                      }));
                    };
                    return (
                      <div
                        key={cfg.id}
                        className="bg-slate-950/80 p-3 rounded-xl border border-indigo-900/40 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-cyan-300">{cfg.label}</span>
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                              <span>₹</span>
                              <NumericInput
                                type="number"
                                min={1}
                                disabled={isPriceEditLocked}
                                value={ratePerCm}
                                onChange={(e) => handleAccessoryRateChange(cfg.rateKey, Number(e.target.value))}
                                className={`w-10 border rounded px-1 text-center font-mono font-bold text-xs focus:outline-none ${
                                  isPriceEditLocked
                                    ? 'bg-slate-950/60 border-slate-800 text-slate-400 cursor-not-allowed'
                                    : 'bg-slate-950 border-cyan-500 text-cyan-300'
                                }`}
                              />
                              <span>/cm</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const defaultLen = entries.length === 0 ? 80 : 50;
                              updateEntries([
                                ...entries,
                                { id: `${cfg.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, lengthCm: defaultLen, qty: 1 },
                              ]);
                            }}
                            className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/40 text-[11px] font-bold flex items-center gap-1"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Add</span>
                          </button>
                        </div>
                        {entries.length > 0 && (
                          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                            {entries.map((bp) => {
                              const unitPrice = bp.lengthCm * ratePerCm;
                              const itemTotal = unitPrice * bp.qty;
                              return (
                                <div
                                  key={bp.id}
                                  className="flex items-center justify-between gap-2 bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <NumericInput
                                      type="number"
                                      min={1}
                                      value={bp.lengthCm}
                                      onChange={(e) =>
                                        updateEntries(
                                          entries.map((item) =>
                                            item.id === bp.id ? { ...item, lengthCm: Math.max(1, Number(e.target.value) || 1) } : item
                                          )
                                        )
                                      }
                                      className="w-14 rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-center font-mono text-white"
                                    />
                                    <span className="text-[10px] text-slate-400">cm</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-emerald-400">₹{itemTotal}</span>
                                    <div className="flex items-center gap-1 bg-slate-950 px-1 py-0.5 rounded border border-slate-800">
                                      <button
                                        type="button"
                                        onClick={() => updateEntries(adjustAccessoryQty(entries, bp.id, -1))}
                                        className="h-4 w-4 rounded bg-slate-800 text-slate-300 flex items-center justify-center font-bold"
                                      >
                                        -
                                      </button>
                                      <span className="w-4 text-center font-mono text-cyan-400">{bp.qty}</span>
                                      <button
                                        type="button"
                                        onClick={() => updateEntries(adjustAccessoryQty(entries, bp.id, 1))}
                                        className="h-4 w-4 rounded bg-slate-800 text-slate-300 flex items-center justify-center font-bold"
                                      >
                                        +
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => updateEntries(entries.filter((item) => item.id !== bp.id))}
                                      className="text-slate-500 hover:text-rose-400"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {customStagingList.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 px-3">Product Name</th>
                        <th className="py-2 px-3">Size (cm)</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        <th className="py-2 px-3 text-right">Base Price</th>
                        <th className="py-2 px-3 text-right">Margin %</th>
                        <th className="py-2 px-3 text-right">Final Unit</th>
                        <th className="py-2 px-3 text-right">Total</th>
                        <th className="py-2 px-3 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-slate-200">
                      {customStagingList.map((ci) => {
                        const finalUnit = computeCustomFinalUnitPrice(ci.basePrice, ci.marginPct);
                        return (
                          <tr key={ci.id}>
                            <td className="py-2 px-3 font-bold text-white">{ci.name}</td>
                            <td className="py-2 px-3 font-mono text-slate-400">
                              {ci.width} × {ci.height}
                            </td>
                            <td className="py-2 px-3 text-right font-mono">{ci.quantity}</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-300">
                              ₹{ci.basePrice.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-cyan-300">
                              +{ci.marginPct}%
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-white">
                              ₹{finalUnit.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">
                              ₹{(finalUnit * ci.quantity).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomStagingList((prev) => prev.filter((x) => x.id !== ci.id))
                                }
                                className="text-rose-400 hover:text-rose-300 font-bold"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="text-xs text-slate-300 font-semibold">
                  Total Ready to Transfer:{' '}
                  <span className="font-mono font-extrabold text-emerald-400">
                    ₹
                    {(
                      customStagingList.reduce(
                        (s, c) =>
                          s + computeCustomFinalUnitPrice(c.basePrice, c.marginPct) * c.quantity,
                        0
                      ) +
                      (customName.trim()
                        ? computeCustomFinalUnitPrice(customBasePrice, customMarginPct) * customQty
                        : 0)
                    ).toLocaleString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={customStagingList.length === 0 && !customName.trim()}
                  onClick={() => {
                    const itemsToSend: CustomDraftItem[] = [...customStagingList];
                    if (customName.trim()) {
                      itemsToSend.push({
                        id: `cust-${Date.now()}`,
                        name: customName.trim(),
                        width: customWidth,
                        height: customHeight,
                        quantity: customQty,
                        basePrice: customBasePrice,
                        marginPct: customMarginPct,
                        accessories: { ...accessories },
                        extraGrillOptions: { ...extraGrillOptions },
                        pattaKambiEnabled,
                        pattaKambiXValue,
                        pattaKambiAmount: pattaKambiEnabled ? liveCalculation.pattaKambiAmount : 0,
                        pattaKambiSqft: pattaKambiEnabled ? liveCalculation.pattaKambiSqft : 0,
                        pattaKambiCost: pattaKambiEnabled ? liveCalculation.pattaKambiCost : undefined,
                        accessoriesList: [
                          ...(liveCalculation.accessoriesList || []),
                          ...(pattaEnabled && pattaAmount > 0
                            ? [
                                {
                                  id: 'patta',
                                  name: `Patta (${pattaTotalCm} cm ÷ 600 × ₹${pattaX}${
                                    pattaQty.trim() !== '' && Number(pattaQty) > 0
                                      ? ` × ${Number(pattaQty)} Qty`
                                      : ''
                                  })`,
                                  qty:
                                    pattaQty.trim() !== '' && Number(pattaQty) > 0
                                      ? Number(pattaQty)
                                      : 1,
                                  unitPrice: Math.round(((Number(pattaTotalCm) || 0) / 600) * (Number(pattaX) || 0)),
                                  total: pattaAmount,
                                },
                              ]
                            : []),
                        ],
                        accessoriesTotal: (liveCalculation.accessoriesTotal || 0) + pattaAmount,
                        extraGrillBreakdowns: liveCalculation.extraGrillBreakdowns ? [...liveCalculation.extraGrillBreakdowns] : undefined,
                        extraGrillTotal: liveCalculation.extraGrillTotal || 0,
                        pattaEnabled,
                        pattaTotalCm,
                        pattaX,
                        pattaQty,
                        pattaAmount,
                      });
                    }
                    prevCustomExtrasRef.current = 0;
                    itemsToSend.forEach((ci) => {
                      const base = Math.max(0, ci.basePrice);
                      const unit = computeCustomFinalUnitPrice(base, ci.marginPct);
                      const tot = unit * Math.max(1, ci.quantity);
                      onAddItem({
                        category: 'custom',
                        code: 'CUSTOM',
                        title: ci.name,
                        panelCount: 1,
                        width: ci.width,
                        height: ci.height,
                        shutterType: ci.name.toLowerCase().includes('without shutter')
                          ? 'without_shutter'
                          : 'with_shutter',
                        ss304Enabled: false,
                        ss304Rate: 0,
                        extraGrillOptions: ci.extraGrillOptions || buildDefaultExtraGrillOptions(rates, false),
                        fertechPoliEnabled: false,
                        fertechPoliRate: 0,
                        fertechPoliShutters: 0,
                        pattaKambiEnabled: Boolean(ci.pattaKambiEnabled),
                        pattaKambiXValue: ci.pattaKambiXValue || 0,
                        accessories: ci.accessories || {
                          boxPartition: 0,
                          splitPartition: 0,
                          louverDesign: 0,
                          checkDesign: 0,
                          simpleDesign: 0,
                        },
                        quantity: ci.quantity,
                        priceIncreasePercentage: ci.marginPct,
                        breakdown: {
                          matchedModelCode: 'CUSTOM',
                          isExactMatch: true,
                          baseWidth: ci.width,
                          baseHeight: ci.height,
                          basePrice: base,
                          baseFramePrice: base,
                          calculatedSubtotal: base,
                          extraWidthCm: 0,
                          extraHeightCm: 0,
                          extraWidthCost: 0,
                          extraHeightCost: 0,
                          ss304Cost: 0,
                          extraGrillCost: ci.extraGrillTotal || 0,
                          extraGrillTotal: ci.extraGrillTotal || 0,
                          extraGrillBreakdowns: ci.extraGrillBreakdowns,
                          fertechPoliCost: 0,
                          pattaKambiEnabled: Boolean(ci.pattaKambiEnabled),
                          pattaKambiAmount: ci.pattaKambiAmount || 0,
                          pattaKambiSqFt: ci.pattaKambiSqft || 0,
                          pattaKambiCost: ci.pattaKambiCost,
                          boxPartitionCost: 0,
                          splitPartitionCost: 0,
                          louverDesignCost: 0,
                          checkDesignCost: 0,
                          simpleDesignCost: 0,
                          accessoriesList: ci.accessoriesList || [],
                          accessoriesTotal: ci.accessoriesTotal || 0,
                          subtotalUnitPrice: base,
                          priceIncreasePct: ci.marginPct,
                          priceIncreasePercentage: ci.marginPct,
                          priceIncreaseAmount: Math.max(0, unit - base),
                          finalUnitPrice: unit,
                          totalPrice: tot,
                        },
                        unitPrice: unit,
                        totalPrice: tot,
                      });
                    });
                    setCustomStagingList([]);
                    setCustomName('');
                    setCustomQty(1);
                    setCustomBasePrice(0);
                    setPattaKambiEnabled(false);
                    setPattaEnabled(false);
                    setPattaTotalCm(0);
                    setPattaX(0);
                    setPattaQty('');
                    setExtraGrillOptions(buildDefaultExtraGrillOptions(rates, false));
                    setAccessories({
                      boxPartition: 0,
                      splitPartition: 0,
                      louverDesign: 0,
                      checkDesign: 0,
                      simpleDesign: 0,
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-40 text-white text-xs font-extrabold shadow-lg shadow-indigo-500/25 transition-all"
                >
                  {editingItem && editingItem.category === 'custom'
                    ? '✓ Save & Update Custom Item'
                    : '+ Add to Billing & Transfer to Estimation'}
                </button>
              </div>
            </div>
          )}

          {/* Form Grid Section */}
          {category !== 'custom' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Model Details & Panels */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Item Title / Location Tag
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={autoFormattedTitle}
                  className="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 py-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              {/* Panel Selector for Windows */}
              {['window', 'kitchen_window', 'french_window'].includes(category) && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center justify-between">
                    <span>
                      Panel Count ({category === 'french_window' ? 'FW1 to FW10' : category === 'kitchen_window' ? 'KW1 to KW10' : 'W1 to W10'})
                    </span>
                    <span className="text-cyan-400 font-bold font-mono">
                      {supportsPartitionVariant ? effectiveCode : category === 'kitchen_window' ? `KW${panelCount}` : `W${panelCount}`} Panel
                    </span>
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handlePanelChange(n)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all ${panelCount === n
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                          }`}
                      >
                        {category === 'french_window' ? `FW${n}` : category === 'kitchen_window' ? `KW${n}` : `W${n}`}
                      </button>
                    ))}
                  </div>

                  {/* Additional Partition Categories (W1A–W5D & FW1A–FW5D) */}
                  {supportsPartitionVariant && panelCount <= 5 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80">
                      <label className="block text-[11px] font-medium text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>
                          {category === 'french_window' ? 'French Window Partition Category' : 'Window Partition Category'}
                        </span>
                        <span className="text-cyan-300 font-mono font-bold">
                          {effectiveCode}
                        </span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {getWindowVariantOptions(panelCount, seriesPrefix).map((opt) => {
                          const active = windowVariant === opt.variant;
                          return (
                            <button
                              key={opt.code}
                              type="button"
                              onClick={() => setWindowVariant(opt.variant)}
                              className={`px-2.5 py-2 rounded-lg text-left transition-all border ${
                                active
                                  ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-sm shadow-cyan-500/10'
                                  : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                              }`}
                            >
                              <div className={`text-xs font-extrabold font-mono ${active ? 'text-cyan-300' : 'text-white'}`}>
                                {opt.code}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {opt.shortLabel}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-cyan-200 font-medium">
                        {formatStandardCatalogProductTitle({
                          category,
                          code: effectiveCode,
                          panelCount,
                          shutterType,
                        })}
                      </div>
                      {activePartitionLayout && (
                        <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-[10.5px] text-amber-200 flex flex-wrap items-center justify-between gap-1 font-mono">
                          <span>
                            Auto Box Partition: <strong>{activePartitionLayout.boxPartitionLengthCm} cm × {activePartitionLayout.boxPartitionQty} qty</strong>
                          </span>
                          <span className="text-amber-300/80">
                            {activePartitionLayout.summaryText}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Formula note pill for 5+ panels */}
                  {panelCount >= 5 && (
                    <div className="mt-2 rounded-lg bg-indigo-950/70 border border-indigo-500/30 p-2 text-[11px] text-indigo-300 flex items-start gap-2">
                      <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-cyan-300">5+ Panel Formula Active:</span>
                        <p className="font-mono text-[10px] mt-0.5 text-slate-300">
                          Price(W{panelCount}) = W{panelCount - 1} + (W{panelCount - 1} - W{panelCount - 2})
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Ventilator Selection */}
              {category === 'ventilator' && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Ventilator Model Code
                  </label>
                  <select
                    value={ventCode}
                    onChange={(e) => setVentCode(e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="V1">V1 - Single Panel Ventilator (60x45)</option>
                    <option value="V2">V2 - Double Panel Ventilator (60x45 / 70x50)</option>
                    <option value="VF">VF - Ventilator with Fan Provision (60x45 / 70x50)</option>
                  </select>
                </div>
              )}

              {/* Door Frame Options */}
              {category === 'door_frame' && (
                <div className="space-y-3 bg-slate-900/50 p-3.5 rounded-xl border border-slate-800">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Door Code & Sill Option
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDoorCode('D1');
                          setWithSill(false);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold ${!withSill
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                          }`}
                      >
                        D1 (Without Sill)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDoorCode('DS');
                          setWithSill(true);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold ${withSill
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                          }`}
                      >
                        DS (With Sill)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Frame Section Size
                    </label>
                    <select
                      value={doorSection}
                      onChange={(e) => handleDoorSectionChange(e.target.value)}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                    >
                      {DOOR_FRAME_RATES.map((r) => {
                        const masterRateObj = rates.doorFrameSectionRates?.[r.section] || r;
                        const activeStepRate = withSill
                          ? masterRateObj.withSillRate
                          : masterRateObj.withoutSillRate;
                        return (
                          <option key={r.section} value={r.section}>
                            {r.section} (Rate: ₹{activeStepRate}/10cm)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              )}

              {/* Shutter Toggle for Windows */}
              {category !== 'door_frame' && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Shutter Specification
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShutterType('without_shutter')}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all border ${shutterType === 'without_shutter'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 ring-1 ring-emerald-500'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
                        }`}
                    >
                      W02 (Without Shutter)
                    </button>
                    <button
                      type="button"
                      onClick={() => setShutterType('with_shutter')}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all border ${shutterType === 'with_shutter'
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 ring-1 ring-cyan-500'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
                        }`}
                    >
                      W02W (With Shutter)
                    </button>
                  </div>
                </div>
              )}

              {/* Patta Kambi (Square Feet Calculation & Costing) Toggle */}
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-cyan-900/40 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-cyan-400" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-200">
                          Patta Kambi (Square Feet)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/60 text-cyan-300 font-mono font-bold text-[11px]">
                          {pattaKambiSqft(width, height).toFixed(2)} SQ.FT
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                        ({width} × {height}) ÷ 929.0304 = {pattaKambiSqft(width, height).toFixed(2)} SQ.FT
                      </span>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pattaKambiEnabled}
                      onChange={(e) => setPattaKambiEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                  </label>
                </div>

                {pattaKambiEnabled && (
                  <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-[10px] text-slate-400">xValue Rate (₹ / SQ.FT)</label>
                      <NumericInput
                        type="number"
                        min={0}
                        step="1"
                        value={pattaKambiXValue}
                        onChange={(e) => setPattaKambiXValue(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold"
                      />
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400">
                        Calculated Patta Kambi Cost ({liveCalculation.pattaKambiCost?.sqft} SQ.FT × ₹{pattaKambiXValue})
                      </div>
                      <div className="text-xs font-bold text-cyan-400 font-mono">
                        +₹{liveCalculation.pattaKambiCost?.amount}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* PATTA: Amount = (Total CM / 600) × X, Qty Optional */}
              {renderPattaCard()}

              {/* Categorized Grill Bars (All use same formula: (Width × Rungs) ÷ 600 × Rate) */}
              <div className="space-y-2.5">
                {GRILL_BAR_CATEGORIES.map((cat) => {
                  const enabledItems = cat.items.filter((item) => extraGrillOptions[item.key]?.enabled);
                  return (
                    <div
                      key={cat.id}
                      className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-emerald-400" />
                          <span className="text-xs font-bold tracking-wide text-slate-200">
                            {cat.title}
                          </span>
                        </div>
                        {enabledItems.length > 0 && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            {enabledItems.length} Selected
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {cat.items.map((item) => {
                          const isSelected = Boolean(extraGrillOptions[item.key]?.enabled);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => {
                                setSs304Enabled(false);
                                setExtraGrillOptions((prev) => {
                                  const next = { ...prev };
                                  const willEnable = !prev[item.key]?.enabled;
                                  for (const meta of EXTRA_GRILL_BAR_META) {
                                    next[meta.key] = {
                                      ...next[meta.key],
                                      enabled: meta.key === item.key ? willEnable : false,
                                    };
                                  }
                                  return next;
                                });
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                                isSelected
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-500/10'
                                  : 'bg-slate-950/70 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                              }`}
                            >
                              <span>{isSelected ? '✓' : '+'}</span>
                              <span>{item.sizeLabel}</span>
                            </button>
                          );
                        })}
                      </div>

                      {enabledItems.length > 0 && (
                        <div className="pt-2.5 border-t border-slate-800 space-y-2.5">
                          {enabledItems.map((item) => {
                            const sel = extraGrillOptions[item.key];
                            const calcItem = liveCalculation.extraGrillBreakdowns?.find(
                              (g) => g.key === item.key
                            );
                            return (
                              <div
                                key={item.key}
                                className="grid grid-cols-2 gap-3 items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/80"
                              >
                                <div>
                                  <label className="block text-[10px] font-semibold text-slate-300 mb-1">
                                    {item.label} — Y-Rate (₹ / Unit)
                                  </label>
                                  <NumericInput
                                    type="number"
                                    value={sel.rate}
                                    onChange={(e) =>
                                      setExtraGrillOptions((prev) => ({
                                        ...prev,
                                        [item.key]: {
                                          ...prev[item.key],
                                          rate: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-300 font-mono"
                                  />
                                </div>
                                <div className="text-right">
                                  <div className="text-[10px] text-slate-400">
                                    Calculated {item.label}
                                  </div>
                                  <div className="text-xs font-bold text-emerald-400 font-mono">
                                    ₹{(calcItem?.total ?? 0).toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Legacy grill options (only shown if editing an older saved item that enabled them) */}
                {ss304Enabled && (
                  <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-emerald-400" />
                        <span className="text-xs font-semibold text-slate-200">
                          SS304 Square Tube
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ss304Enabled}
                          onChange={(e) => setSs304Enabled(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                      </label>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 items-center">
                      <div>
                        <label className="block text-[10px] text-slate-400">Y-Rate (₹ / Unit)</label>
                        <NumericInput
                          type="number"
                          value={ss304Rate}
                          onChange={(e) => setSs304Rate(Number(e.target.value))}
                          className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-300 font-mono"
                        />
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">Calculated SS304 Square Tube</div>
                        <div className="text-xs font-bold text-emerald-400 font-mono">
                          ₹{liveCalculation.ss304Total.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {LEGACY_EXTRA_GRILL_BAR_META.filter((m) => extraGrillOptions[m.key]?.enabled).map((meta) => {
                  const sel = extraGrillOptions[meta.key];
                  const calcItem = liveCalculation.extraGrillBreakdowns?.find((g) => g.key === meta.key);
                  return (
                    <div key={meta.key} className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-emerald-400" />
                          <span className="text-xs font-semibold text-slate-200">{meta.label}</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sel.enabled}
                            onChange={(e) =>
                              setExtraGrillOptions((prev) => ({
                                ...prev,
                                [meta.key]: { ...prev[meta.key], enabled: e.target.checked },
                              }))
                            }
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                        </label>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 items-center">
                        <div>
                          <label className="block text-[10px] text-slate-400">Y-Rate (₹ / Unit)</label>
                          <NumericInput
                            type="number"
                            value={sel.rate}
                            onChange={(e) =>
                              setExtraGrillOptions((prev) => ({
                                ...prev,
                                [meta.key]: { ...prev[meta.key], rate: Number(e.target.value) },
                              }))
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-300 font-mono"
                          />
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">Calculated {meta.label}</div>
                          <div className="text-xs font-bold text-emerald-400 font-mono">
                            ₹{(calcItem?.total ?? 0).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Middle Column: Dimensions & Quick Presets */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span>Target Dimensions (cm)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setWidth(height);
                        setHeight(width);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950/70 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold transition-colors"
                      title="Swap Width ↔ Height (Alt+X)"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                      <span>Swap (Alt+X)</span>
                    </button>
                  </div>
                  <span className="text-xs text-cyan-400 font-mono font-semibold bg-cyan-950/70 px-2 py-0.5 rounded border border-cyan-800">
                    Auto Baseline: {liveCalculation.matchedBaseSize.width} × {liveCalculation.matchedBaseSize.height} cm
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {/* Width */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Width (cm)
                    </label>
                    <div className="relative flex items-center">
                      <input
                        ref={widthInputRef}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={width}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) setWidth(val);
                          else if (e.target.value === '') setWidth(0);
                        }}
                        className="w-full rounded-xl bg-slate-900/90 border border-slate-700 pl-3 pr-10 py-2 text-sm font-bold text-white focus:border-cyan-500 focus:outline-none"
                      />
                      <span className="absolute right-3 text-xs font-mono font-semibold text-cyan-400 pointer-events-none">
                        cm
                      </span>
                    </div>

                    {/* Easy Quick Step Buttons (-10, -5, -1, +1, +5, +10) */}
                    <div className="mt-2 grid grid-cols-6 gap-1">
                      {[-10, -5, -1, 1, 5, 10].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => setWidth((prev) => Math.max(30, Math.min(600, (prev || 0) + delta)))}
                          className={`py-1 rounded-lg text-[10px] font-mono font-bold border transition-all active:scale-95 ${delta < 0
                              ? 'bg-slate-900 hover:bg-rose-950/70 text-rose-300 border-slate-800 hover:border-rose-700/60'
                              : 'bg-slate-900 hover:bg-cyan-950/70 text-cyan-300 border-slate-800 hover:border-cyan-700/60'
                            }`}
                          title={`${delta > 0 ? 'Add' : 'Subtract'} ${Math.abs(delta)} cm to Width`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>

                    {liveCalculation.widthDiff !== 0 && (
                      <div className="text-[10px] font-semibold mt-1 text-cyan-400">
                        Δ Width: {liveCalculation.widthDiff > 0 ? `+${liveCalculation.widthDiff}` : liveCalculation.widthDiff} cm
                      </div>
                    )}
                  </div>

                  {/* Height */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Height (cm)
                    </label>
                    <div className="relative flex items-center">
                      <input
                        ref={heightInputRef}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={height}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) setHeight(val);
                          else if (e.target.value === '') setHeight(0);
                        }}
                        className="w-full rounded-xl bg-slate-900/90 border border-slate-700 pl-3 pr-10 py-2 text-sm font-bold text-white focus:border-cyan-500 focus:outline-none"
                      />
                      <span className="absolute right-3 text-xs font-mono font-semibold text-cyan-400 pointer-events-none">
                        cm
                      </span>
                    </div>

                    {/* Easy Quick Step Buttons (-10, -5, -1, +1, +5, +10) */}
                    <div className="mt-2 grid grid-cols-6 gap-1">
                      {[-10, -5, -1, 1, 5, 10].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => setHeight((prev) => Math.max(30, Math.min(400, (prev || 0) + delta)))}
                          className={`py-1 rounded-lg text-[10px] font-mono font-bold border transition-all active:scale-95 ${delta < 0
                              ? 'bg-slate-900 hover:bg-rose-950/70 text-rose-300 border-slate-800 hover:border-rose-700/60'
                              : 'bg-slate-900 hover:bg-cyan-950/70 text-cyan-300 border-slate-800 hover:border-cyan-700/60'
                            }`}
                          title={`${delta > 0 ? 'Add' : 'Subtract'} ${Math.abs(delta)} cm to Height`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>

                    {liveCalculation.heightDiff !== 0 && (
                      <div className="text-[10px] font-semibold mt-1 text-cyan-400">
                        Δ Height: {liveCalculation.heightDiff > 0 ? `+${liveCalculation.heightDiff}` : liveCalculation.heightDiff} cm
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Standard Dimension Presets */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Quick Series Presets ({category.replace('_', ' ').toUpperCase()})
                </label>
                <div className="flex overflow-x-auto gap-1.5 pb-1 scrollbar-none sm:flex-wrap">
                  {(() => {
                    let presets = [
                      { w: 60, h: 100, label: '60×100 (W1)' },
                      { w: 60, h: 140, label: '60×140 (W1)' },
                      { w: 100, h: 140, label: '100×140 (W2)' },
                      { w: 150, h: 140, label: '150×140 (W3)' },
                      { w: 150, h: 150, label: '150×150 (W3)' },
                      { w: 200, h: 180, label: '200×180 (W4)' },
                    ];

                    if (category === 'kitchen_window') {
                      presets = [
                        { w: 60, h: 100, label: '60×100 (KW1)' },
                        { w: 100, h: 100, label: '100×100 (KW2)' },
                        { w: 150, h: 100, label: '150×100 (KW3)' },
                        { w: 200, h: 100, label: '200×100 (KW4)' },
                        { w: 100, h: 110, label: '100×110 (KW2)' },
                      ];
                    } else if (category === 'french_window') {
                      presets = [
                        { w: 60, h: 180, label: '60×180 (FW1)' },
                        { w: 100, h: 180, label: '100×180 (FW2)' },
                        { w: 150, h: 180, label: '150×180 (FW3)' },
                        { w: 200, h: 180, label: '200×180 (FW4)' },
                        { w: 120, h: 210, label: '120×210 (FW)' },
                      ];
                    } else if (category === 'ventilator') {
                      presets = [
                        { w: 60, h: 45, label: '60×45 (V1/V2/VF)' },
                        { w: 70, h: 50, label: '70×50 (V2/VF)' },
                      ];
                    } else if (category === 'door_frame') {
                      presets = [
                        { w: 90, h: 210, label: '90×210 (D1/DS)' },
                        { w: 100, h: 210, label: '100×210 (D1/DS)' },
                        { w: 110, h: 210, label: '110×210 (MD 6"x4")' },
                        { w: 120, h: 210, label: '120×210 (MD 6"x4")' },
                        { w: 130, h: 210, label: '130×210 (MD 8"x4")' },
                        { w: 140, h: 210, label: '140×210 (MD 10"x4")' },
                      ];
                    }

                    return presets.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setWidth(preset.w);
                          setHeight(preset.h);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-[11px] font-mono text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800 shrink-0"
                      >
                        {preset.label}
                      </button>
                    ));
                  })()}
                </div>
              </div>

              {/* Fertech Poli Shutter Profile Toggle */}
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-cyan-900/40 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-cyan-400" />
                    <div>
                      <span className="text-xs font-semibold text-slate-200 block">
                        Custom Polipipe (2.5" × 0.75")
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Auto-calculates shutter running length & adds to costing
                      </span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fertechPoliEnabled}
                      onChange={(e) => setFertechPoliEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                  </label>
                </div>

                {fertechPoliEnabled && (
                  <div className="mt-3 pt-3 border-t border-slate-800 space-y-3">
                    {/* Partition Question Toggle */}
                    <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-slate-200 block">Has Internal Partition?</span>
                        <span className="text-[10px] text-slate-400">
                          {fertechHasPartition ? 'Yes: Calculate each partitioned section separately' : 'No: Calculate original shutters'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900 p-0.5 rounded-lg border border-slate-700">
                        <button
                          type="button"
                          onClick={() => setFertechHasPartition(false)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${!fertechHasPartition
                            ? 'bg-cyan-500 text-slate-950 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                            }`}
                        >
                          No
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFertechHasPartition(true);
                            if (!fertechUpperHeight) setFertechUpperHeight(50);
                            if (!fertechLowerHeight) setFertechLowerHeight(Math.max(0, height - 50));
                            setShowPartitionModal(true);
                          }}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${fertechHasPartition
                            ? 'bg-cyan-500 text-slate-950 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                            }`}
                        >
                          Yes
                        </button>
                      </div>
                    </div>

                    {!fertechHasPartition ? (
                      /* IF PARTITION = NO: Original shutters */
                      <div className="grid grid-cols-2 gap-3 items-center">
                        <div>
                          <label className="block text-[10px] text-slate-400">Shutter Count</label>
                          <NumericInput
                            type="number"
                            min={1}
                            max={10}
                            value={fertechPoliShutters}
                            onChange={(e) => setFertechPoliShutters(Math.max(1, Number(e.target.value)))}
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-cyan-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400">Rate (₹ per 600 cm)</label>
                          <NumericInput
                            type="number"
                            min={1}
                            value={fertechPoliRate}
                            onChange={(e) => setFertechPoliRate(Number(e.target.value))}
                            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-cyan-300 font-mono"
                          />
                        </div>
                      </div>
                    ) : (
                      /* IF PARTITION = YES: Independent Column Partition Configuration */
                      <div className="space-y-3 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wide">
                              Partition Configuration ({panelCount} Columns • {liveCalculation.fertechPoliDetails?.sectionsCount || (panelCount * 2)} Individual Shutters)
                            </span>
                            <p className="text-[10px] text-slate-400">
                              Configure each column independently with no partition, 1 partition, or multiple sections
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowPartitionModal(true)}
                              className="text-[10px] text-cyan-300 hover:text-white bg-cyan-900/60 px-2.5 py-1 rounded-lg border border-cyan-700 font-bold flex items-center gap-1 shadow-sm"
                            >
                              <Sliders className="h-3 w-3" />
                              <span>Open Partition Screen</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                // Reset all columns to uniform 50cm / remaining
                                const cols: import('../types/quotation').ColumnPartitionConfig[] = [];
                                for (let i = 0; i < panelCount; i++) {
                                  const name = panelCount === 1 ? 'Single Column' : panelCount === 2 ? (i === 0 ? 'Left Column' : 'Right Column') : (i === 0 ? 'Left Column' : i === 1 ? 'Centre Column' : 'Right Column');
                                  cols.push({
                                    id: `col-${i + 1}`,
                                    name,
                                    hasPartition: true,
                                    sections: [
                                      { id: `col-${i + 1}-s1`, name: 'Upper Section', rawHeightCm: 50, calculatedHeightCm: 36.9 },
                                      { id: `col-${i + 1}-s2`, name: 'Lower Section', rawHeightCm: Math.max(0, height - 50), calculatedHeightCm: Math.max(0, height - 50 - 13.1) },
                                    ],
                                  });
                                }
                                setFertechColumns(cols);
                              }}
                              className="text-[10px] text-slate-400 hover:text-white bg-slate-900 px-2 py-1 rounded-lg border border-slate-700"
                            >
                              Reset Uniform
                            </button>
                          </div>
                        </div>

                        {/* Columns List */}
                        <div className="space-y-3 pt-1">
                          {Array.from({ length: panelCount }).map((_, colIdx) => {
                            const colName = panelCount === 1 ? 'Single Column' : panelCount === 2 ? (colIdx === 0 ? 'Left Column' : 'Right Column') : (colIdx === 0 ? 'Left Column' : colIdx === 1 ? 'Centre Column' : 'Right Column');
                            const activeCol = fertechColumns[colIdx] || {
                              id: `col-${colIdx + 1}`,
                              name: colName,
                              hasPartition: true,
                              sections: [
                                { id: `col-${colIdx + 1}-s1`, name: 'Upper Section', rawHeightCm: fertechUpperHeight, calculatedHeightCm: Math.max(0, fertechUpperHeight - 13.1) },
                                { id: `col-${colIdx + 1}-s2`, name: 'Lower Section', rawHeightCm: fertechLowerHeight, calculatedHeightCm: Math.max(0, fertechLowerHeight - 13.1) },
                              ],
                            };

                            return (
                              <div key={colIdx} className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800/80 space-y-2">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-bold text-white">{activeCol.name}</span>
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                                      Width: {(activeCol.customWidthCm ?? liveCalculation.fertechPoliDetails?.shutterWidth ?? 0).toFixed(2)} cm
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px]">
                                    <span className="text-slate-400">Partition:</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...(fertechColumns.length === panelCount ? fertechColumns : Array.from({ length: panelCount }, (__, i) => ({
                                          id: `col-${i + 1}`,
                                          name: panelCount === 1 ? 'Single Column' : panelCount === 2 ? (i === 0 ? 'Left Column' : 'Right Column') : (i === 0 ? 'Left Column' : i === 1 ? 'Centre Column' : 'Right Column'),
                                          hasPartition: true,
                                          sections: [
                                            { id: `col-${i + 1}-s1`, name: 'Upper Section', rawHeightCm: fertechUpperHeight, calculatedHeightCm: Math.max(0, fertechUpperHeight - 13.1) },
                                            { id: `col-${i + 1}-s2`, name: 'Lower Section', rawHeightCm: fertechLowerHeight, calculatedHeightCm: Math.max(0, fertechLowerHeight - 13.1) },
                                          ],
                                        })))];
                                        updated[colIdx] = {
                                          ...activeCol,
                                          hasPartition: !activeCol.hasPartition,
                                          sections: !activeCol.hasPartition ? [
                                            { id: `col-${colIdx + 1}-s1`, name: 'Upper Section', rawHeightCm: fertechUpperHeight, calculatedHeightCm: Math.max(0, fertechUpperHeight - 13.1) },
                                            { id: `col-${colIdx + 1}-s2`, name: 'Lower Section', rawHeightCm: fertechLowerHeight, calculatedHeightCm: Math.max(0, fertechLowerHeight - 13.1) },
                                          ] : [
                                            { id: `col-${colIdx + 1}-full`, name: 'Full Height Shutter', rawHeightCm: height, calculatedHeightCm: Math.max(0, height - 13.1) }
                                          ]
                                        };
                                        setFertechColumns(updated);
                                      }}
                                      className={`px-2 py-0.5 rounded font-semibold ${activeCol.hasPartition ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}
                                    >
                                      {activeCol.hasPartition ? 'YES' : 'NO'}
                                    </button>
                                  </div>
                                </div>

                                {activeCol.hasPartition ? (
                                  <div className="space-y-1.5 pl-1 border-l-2 border-cyan-500/30">
                                    {activeCol.sections.map((sec, sIdx) => (
                                      <div key={sec.id} className="flex items-center gap-2 text-[10px]">
                                        <span className="w-24 text-slate-400 truncate">{sec.name}:</span>
                                        <div className="flex items-center gap-1">
                                          <NumericInput
                                            type="number"
                                            step="0.1"
                                            value={sec.rawHeightCm}
                                            onChange={(e) => {
                                              const val = Number(e.target.value);
                                              const updated = [...(fertechColumns.length === panelCount ? fertechColumns : Array.from({ length: panelCount }, (__, i) => ({
                                                id: `col-${i + 1}`,
                                                name: panelCount === 1 ? 'Single Column' : panelCount === 2 ? (i === 0 ? 'Left Column' : 'Right Column') : (i === 0 ? 'Left Column' : i === 1 ? 'Centre Column' : 'Right Column'),
                                                hasPartition: true,
                                                sections: [
                                                  { id: `col-${i + 1}-s1`, name: 'Upper Section', rawHeightCm: fertechUpperHeight, calculatedHeightCm: Math.max(0, fertechUpperHeight - 13.1) },
                                                  { id: `col-${i + 1}-s2`, name: 'Lower Section', rawHeightCm: fertechLowerHeight, calculatedHeightCm: Math.max(0, fertechLowerHeight - 13.1) },
                                                ],
                                              })))];
                                              const newSections = [...activeCol.sections];
                                              newSections[sIdx] = { ...sec, rawHeightCm: val, calculatedHeightCm: Math.max(0, val - 13.1) };
                                              // If 2 sections, auto adjust remaining
                                              if (newSections.length === 2 && sIdx === 0) {
                                                const remaining = Math.max(0, height - val);
                                                newSections[1] = { ...newSections[1], rawHeightCm: remaining, calculatedHeightCm: Math.max(0, remaining - 13.1) };
                                              }
                                              updated[colIdx] = { ...activeCol, sections: newSections };
                                              setFertechColumns(updated);
                                            }}
                                            className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-cyan-300 font-mono text-center font-bold"
                                          />
                                          <span className="text-slate-400">cm</span>
                                        </div>
                                        <span className="text-slate-500 font-mono text-[9px]">
                                          (Net: {Math.max(0, sec.rawHeightCm - 12.70 - 0.40).toFixed(2)} cm)
                                        </span>
                                        {activeCol.sections.length > 2 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updated = [...(fertechColumns.length === panelCount ? fertechColumns : [])];
                                              const newSections = activeCol.sections.filter((s) => s.id !== sec.id);
                                              updated[colIdx] = { ...activeCol, sections: newSections };
                                              setFertechColumns(updated);
                                            }}
                                            className="text-rose-400 hover:text-rose-300 ml-auto"
                                          >
                                            ×
                                          </button>
                                        )}
                                      </div>
                                    ))}
                                    <div className="pt-1 flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = [...(fertechColumns.length === panelCount ? fertechColumns : Array.from({ length: panelCount }, (__, i) => ({
                                            id: `col-${i + 1}`,
                                            name: panelCount === 1 ? 'Single Column' : panelCount === 2 ? (i === 0 ? 'Left Column' : 'Right Column') : (i === 0 ? 'Left Column' : i === 1 ? 'Centre Column' : 'Right Column'),
                                            hasPartition: true,
                                            sections: [
                                              { id: `col-${i + 1}-s1`, name: 'Upper Section', rawHeightCm: fertechUpperHeight, calculatedHeightCm: Math.max(0, fertechUpperHeight - 13.1) },
                                              { id: `col-${i + 1}-s2`, name: 'Lower Section', rawHeightCm: fertechLowerHeight, calculatedHeightCm: Math.max(0, fertechLowerHeight - 13.1) },
                                            ],
                                          })))];
                                          const newSections = [
                                            ...activeCol.sections,
                                            {
                                              id: `sec-${Date.now()}-${activeCol.sections.length + 1}`,
                                              name: `Section ${activeCol.sections.length + 1}`,
                                              rawHeightCm: 40,
                                              calculatedHeightCm: Math.max(0, 40 - 13.1),
                                            },
                                          ];
                                          updated[colIdx] = { ...activeCol, sections: newSections };
                                          setFertechColumns(updated);
                                        }}
                                        className="text-[9px] text-cyan-400 hover:text-white underline"
                                      >
                                        + Add Section to {activeCol.name}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-slate-400 font-mono pl-1">
                                    Full-height shutter: Height = {height} cm (Net: {Math.max(0, height - 12.70 - 0.40).toFixed(2)} cm)
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Deduction & Calculation Summary Panel */}
                        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono space-y-1.5">
                          <div className="text-slate-300 font-bold border-b border-slate-800 pb-1 flex justify-between">
                            <span>FP01 CALCULATION SUMMARY</span>
                            <span className="text-cyan-400">{liveCalculation.fertechPoliDetails?.sectionsCount || 0} Individual Shutters</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-slate-400">
                            <div>Outside Frame Deduction: <strong className="text-white">12.70 cm (2.5" × 2)</strong></div>
                            <div>Clearance Deduction: <strong className="text-white">0.40 cm / shutter</strong></div>
                            <div>Total Vertical Members: <strong className="text-white">{liveCalculation.fertechPoliDetails?.totalVerticalLength ?? 0} cm</strong></div>
                            <div>Total Horizontal Members: <strong className="text-white">{liveCalculation.fertechPoliDetails?.totalHorizontalLength ?? 0} cm</strong></div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-[10px] bg-slate-950/60 p-2 rounded-lg border border-slate-800 font-mono">
                      <span className="text-slate-400">
                        Total Running Length: <strong className="text-slate-200">{liveCalculation.fertechPoliRunningLength} cm</strong>
                      </span>
                      <span className="text-cyan-400 font-bold text-xs">
                        +₹{liveCalculation.fertechPoliTotal?.toLocaleString('en-IN') || 0}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Item Percentage Increase / Margin Control Card */}
              <div className="bg-slate-900/80 p-3.5 rounded-xl border border-emerald-900/40 shadow-md">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">
                        Item Price Percentage Increase / Margin (%)
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {priceIncreasePct > 0
                          ? `Base ÷ ${Number((100 - Math.min(99.99, priceIncreasePct)).toFixed(2))} × 100`
                          : 'Formula: Base ÷ (100 - X) × 100'}
                      </span>
                    </div>
                  </div>
                  {priceIncreasePct > 0 && (
                    <span className="text-[10px] font-mono font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                      +{priceIncreasePct}% (+₹{liveCalculation.priceIncreaseAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })})
                    </span>
                  )}
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {[0, 5, 10, 15, 20, 25, 30].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setPriceIncreasePct(pct)}
                      className={`py-1 rounded text-[11px] font-mono font-bold transition-all border ${priceIncreasePct === pct
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 ring-1 ring-emerald-500/30'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
                        }`}
                    >
                      {pct === 0 ? '0%' : `+${pct}%`}
                    </button>
                  ))}
                </div>

                {/* Range Slider & Custom Percentage Input */}
                <div className="flex items-center gap-3 pt-1">
                  <input
                    type="range"
                    min={0}
                    max={99}
                    step={1}
                    value={Math.min(99, priceIncreasePct)}
                    onChange={(e) => setPriceIncreasePct(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] font-mono text-slate-400">+</span>
                    <NumericInput
                      type="number"
                      min={0}
                      max={99.99}
                      step="any"
                      value={priceIncreasePct}
                      onChange={(e) => setPriceIncreasePct(Math.max(0, Math.min(99.99, Number(e.target.value) || 0)))}
                      className="w-14 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-xs text-emerald-300 font-mono font-bold text-center focus:border-emerald-500 focus:outline-none"
                    />
                    <span className="text-xs font-mono font-bold text-emerald-400">%</span>
                  </div>
                </div>
              </div>

              {/* Live Price Breakdown & Add to Quotation Card (RIGHT NEXT TO MEASUREMENTS!) */}
              <div className="rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 p-3.5 border border-indigo-500/40 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/40 shrink-0">
                      <DollarSign className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          Live Price Breakdown
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyText}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all ${copied
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-600 shadow-sm'
                            : 'bg-slate-800/90 hover:bg-slate-700 text-cyan-300 hover:text-white border-slate-700'
                            }`}
                          title="Copy configuration & price breakdown as text to clipboard"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              <span>COPIED!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-cyan-400" />
                              <span>COPY TEXT</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                        <span className="text-xl font-black text-white font-mono">
                          ₹{liveCalculation.finalUnitPrice.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          (Total: <strong className="text-emerald-400 font-bold">₹{liveCalculation.totalPrice.toLocaleString('en-IN')}</strong>)
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                          {liveCalculation.pattaKambiSqft} SQ.FT
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyText}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all shadow-md active:scale-95 ${copied
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-600 shadow-emerald-950/50'
                        : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border-slate-700'
                        }`}
                      title="Copy full item specification & price breakdown text"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Copied Text!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-cyan-400" />
                          <span>Copy Text</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowLiveBreakdown(!showLiveBreakdown)}
                      className="text-[11px] font-medium text-indigo-300 hover:text-white flex items-center gap-1 bg-indigo-900/40 px-2 py-1.5 rounded-lg border border-indigo-700/50"
                    >
                      {showLiveBreakdown ? 'Hide Details' : 'Show Details'}
                      {showLiveBreakdown ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveAndNew}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 hover:text-white px-3.5 py-2 text-xs font-bold transition-all shadow-md active:scale-95"
                      title="Save current item to quotation and reset form for a new item"
                    >
                      <Plus className="h-4 w-4 text-cyan-400" />
                      <span>Save & New</span>
                    </button>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-fuchsia-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/30 hover:opacity-95 active:scale-95 transition-all"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{editingItem ? 'Update Item' : 'Add to Quote'}</span>
                    </button>
                  </div>
                </div>

                {/* Step Details Pipeline */}
                {showLiveBreakdown && (
                  <div className="mt-3 pt-2.5 border-t border-indigo-900/50 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-slate-950/60 p-2 rounded-lg border border-cyan-800/60">
                      <span className="text-[9px] text-slate-400 block font-semibold">Patta Kambi Sq.Ft</span>
                      <span className="font-bold text-cyan-300 font-mono text-xs">{liveCalculation.pattaKambiSqft} SQ.FT</span>
                      <span className="text-[9px] text-slate-500 font-mono block mt-0.5">
                        ({width} × {height}) ÷ 929.0304
                      </span>
                    </div>

                    <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                      <span className="text-[9px] text-slate-400 block font-semibold">Matched Base Model</span>
                      <span className="font-bold text-cyan-300 font-mono text-xs">{liveCalculation.matchedCatalogCode} (₹{liveCalculation.basePrice.toLocaleString('en-IN')})</span>
                      <span className="text-[9px] text-slate-500 font-mono block mt-0.5">
                        Base: {liveCalculation.matchedBaseSize.width} × {liveCalculation.matchedBaseSize.height} cm
                      </span>
                    </div>

                    <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] text-slate-400 font-semibold">Height Adj (Step 1)</span>
                        <span className="text-[9px] font-mono text-cyan-400 font-semibold">
                          Δ {liveCalculation.heightDiff > 0 ? `+${liveCalculation.heightDiff}` : `${liveCalculation.heightDiff}`} cm
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-1 mt-0.5">
                        <span className={`font-bold font-mono text-xs ${liveCalculation.heightAdjTotal >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {liveCalculation.heightAdjTotal >= 0 ? `+₹${liveCalculation.heightAdjTotal}` : `-₹${Math.abs(liveCalculation.heightAdjTotal)}`}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {liveCalculation.heightDiff !== 0
                            ? `(${Math.abs(liveCalculation.heightDiff)}÷10) × ₹${liveCalculation.heightAdjStepRate}`
                            : `@ ₹${liveCalculation.heightAdjStepRate}/10cm`}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] text-slate-400 font-semibold">Width Adj (Step 2)</span>
                        <span className="text-[9px] font-mono text-cyan-400 font-semibold">
                          Δ {liveCalculation.widthDiff > 0 ? `+${liveCalculation.widthDiff}` : `${liveCalculation.widthDiff}`} cm
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-1 mt-0.5">
                        <span className={`font-bold font-mono text-xs ${liveCalculation.widthAdjTotal >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {liveCalculation.widthAdjTotal >= 0 ? `+₹${liveCalculation.widthAdjTotal}` : `-₹${Math.abs(liveCalculation.widthAdjTotal)}`}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {liveCalculation.widthDiff !== 0
                            ? `(${Math.abs(liveCalculation.widthDiff)}÷10) × ₹${liveCalculation.widthAdjStepRate}`
                            : `@ ₹${liveCalculation.widthAdjStepRate}/10cm`}
                        </span>
                      </div>
                    </div>

                    {liveCalculation.fertechPoliEnabled && (
                      <div className="bg-slate-950/60 p-2 rounded-lg border border-cyan-500/40">
                        <span className="text-[9px] text-slate-400 block font-semibold">Custom Polipipe ({liveCalculation.fertechPoliShutters} Shutter)</span>
                        <span className="font-bold text-cyan-300 font-mono">
                          +₹{liveCalculation.fertechPoliTotal?.toLocaleString('en-IN') || 0}
                        </span>
                      </div>
                    )}

                    {liveCalculation.ss304Enabled && (
                      <div className="bg-slate-950/60 p-2 rounded-lg border border-emerald-500/40">
                        <span className="text-[9px] text-slate-400 block font-semibold">SS304 Square Tube ({liveCalculation.ss304Rungs} Rungs)</span>
                        <span className="font-bold text-emerald-400 font-mono">
                          +₹{liveCalculation.ss304Total.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}

                    {liveCalculation.extraGrillBreakdowns?.map((g) => (
                      <div key={g.key} className="bg-slate-950/60 p-2 rounded-lg border border-emerald-500/40">
                        <span className="text-[9px] text-slate-400 block font-semibold">{g.label} ({g.rungs} Rungs)</span>
                        <span className="font-bold text-emerald-400 font-mono">
                          +₹{g.total.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}

                    {liveCalculation.pattaKambiEnabled && liveCalculation.pattaKambiCost && (
                      <div className="bg-slate-950/60 p-2 rounded-lg border border-cyan-500/40">
                        <span className="text-[9px] text-slate-400 block font-semibold">
                          Patta Kambi Cost ({liveCalculation.pattaKambiCost.sqft} SQ.FT @ ₹{liveCalculation.pattaKambiCost.xValue})
                        </span>
                        <span className="font-bold text-cyan-300 font-mono">
                          +₹{liveCalculation.pattaKambiCost.amount}
                        </span>
                      </div>
                    )}

                    {liveCalculation.priceIncreasePercentage > 0 && (
                      <div className="bg-slate-950/60 p-2 rounded-lg border border-emerald-500/40">
                        <span className="text-[9px] text-slate-400 block font-semibold">Percentage Increase</span>
                        <span className="font-bold text-emerald-400 font-mono">
                          +{liveCalculation.priceIncreasePercentage}% (+₹{liveCalculation.priceIncreaseAmount.toLocaleString('en-IN')})
                        </span>
                      </div>
                    )}

                    <div className="bg-slate-950/60 p-2 rounded-lg border border-indigo-500/40">
                      <span className="text-[9px] text-slate-400 block font-semibold">Rule 11 Rounding</span>
                      <span className="font-bold text-fuchsia-300 font-mono">
                        ₹{Math.round(liveCalculation.rawUnitPrice)} → ₹{liveCalculation.finalUnitPrice}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Accessories & Quantity */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">Accessories Catalog</span>
                    {liveCalculation.accessoriesTotal > 0 && (
                      <span className="text-[10px] font-mono font-bold text-cyan-300 px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-800">
                        Total: ₹{liveCalculation.accessoriesTotal.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPriceEditLocked(!isPriceEditLocked)}
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition-all ${isPriceEditLocked
                        ? 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200 hover:border-slate-600'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                        }`}
                      title={isPriceEditLocked ? 'Unlock to edit accessory price rates' : 'Lock accessory price rates'}
                    >
                      {isPriceEditLocked ? (
                        <>
                          <Lock className="h-3 w-3 text-slate-400" />
                          <span>Lock Rates</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3 w-3 text-amber-400" />
                          <span>Edit Rates</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAccessoriesMinimized(!isAccessoriesMinimized)}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-all"
                      title={isAccessoriesMinimized ? 'Expand Accessories Catalog' : 'Minimize Accessories Catalog'}
                    >
                      {isAccessoriesMinimized ? (
                        <>
                          <Maximize2 className="h-3 w-3 text-cyan-400" />
                          <span>Expand</span>
                        </>
                      ) : (
                        <>
                          <Minimize2 className="h-3 w-3 text-indigo-400" />
                          <span>Minimize</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isAccessoriesMinimized ? (
                  <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 text-xs flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">
                      {liveCalculation.accessoriesTotal > 0 ? (
                        <span className="text-cyan-300 font-semibold font-mono">
                          Configured ({liveCalculation.accessoriesList.length} items): +₹{liveCalculation.accessoriesTotal.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="italic text-slate-500">No accessories added (₹0)</span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAccessoriesMinimized(false)}
                      className="text-[10px] text-cyan-400 hover:underline font-semibold"
                    >
                      Expand Catalog
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    {/* Box Partition Manager Section */}
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-900/40 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-cyan-300">Box Partition</span>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                            <span>₹</span>
                            <NumericInput
                              type="number"
                              min={1}
                              disabled={isPriceEditLocked}
                              value={accessories.customRates?.boxPartitionRatePerCm ?? 12}
                              onChange={(e) => handleAccessoryRateChange('boxPartitionRatePerCm', Number(e.target.value))}
                              className={`w-12 border rounded px-1 text-center font-mono font-bold text-xs focus:outline-none ${isPriceEditLocked
                                ? 'bg-slate-950/60 border-slate-800 text-slate-400 cursor-not-allowed'
                                : 'bg-slate-950 border-cyan-500 text-cyan-300 focus:border-cyan-400'
                                }`}
                              title={isPriceEditLocked ? 'Click Lock button to unlock rate editing' : 'Edit Box Partition rate per cm'}
                            />
                            <span>/cm</span>
                            <button
                              type="button"
                              onClick={() => setIsPriceEditLocked(!isPriceEditLocked)}
                              className="ml-0.5 p-0.5 text-slate-500 hover:text-cyan-400"
                              title={isPriceEditLocked ? 'Unlock price rate editing' : 'Lock price rate'}
                            >
                              {isPriceEditLocked ? (
                                <Lock className="h-3 w-3 text-slate-500" />
                              ) : (
                                <Unlock className="h-3 w-3 text-amber-400" />
                              )}
                            </button>
                          </div>
                          {accessories.boxPartitions && accessories.boxPartitions.length > 0 && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                              {accessories.boxPartitions.length} Lengths
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const current = accessories.boxPartitions || [];
                              const defaultLen = current.length === 0 ? 80 : 50;
                              const newEntry = {
                                id: `bp-${Date.now()}-${Math.random().toString(36).substr(2, 3)}`,
                                lengthCm: defaultLen,
                                qty: 1,
                              };
                              const updated = [...current, newEntry];
                              const totalQty = updated.reduce((s, p) => s + p.qty, 0);
                              setAccessories((prev) => ({
                                ...prev,
                                boxPartitions: updated,
                                boxPartition: totalQty,
                              }));
                              setIsBoxPartitionMinimized(false);
                            }}
                            className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/40 text-[11px] font-bold flex items-center gap-1"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Add</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsBoxPartitionMinimized(!isBoxPartitionMinimized)}
                            className="px-2 py-1 rounded-lg bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold flex items-center gap-1"
                            title={isBoxPartitionMinimized ? 'Expand Box Partition List' : 'Minimize Box Partition List'}
                          >
                            {isBoxPartitionMinimized ? (
                              <>
                                <Maximize2 className="h-3 w-3 text-cyan-400" />
                                <span>Expand</span>
                              </>
                            ) : (
                              <>
                                <Minimize2 className="h-3 w-3 text-indigo-400" />
                                <span>Minimize</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Minimized Summary View */}
                      {isBoxPartitionMinimized ? (
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                          <div className="text-[11px] text-slate-300">
                            {(!accessories.boxPartitions || accessories.boxPartitions.length === 0) ? (
                              <span className="text-slate-500 italic">No Box Partitions added</span>
                            ) : (
                              <span>
                                <strong className="text-cyan-300">{accessories.boxPartitions.length} Partitions Configured:</strong>{' '}
                                {accessories.boxPartitions.map((p) => `${p.lengthCm}cm (×${p.qty})`).join(', ')}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsBoxPartitionMinimized(false)}
                            className="text-[10px] text-cyan-400 hover:underline font-semibold"
                          >
                            Edit / View
                          </button>
                        </div>
                      ) : (
                        /* Expanded List of configured box partition lengths */
                        (!accessories.boxPartitions || accessories.boxPartitions.length === 0) ? (
                          <div className="text-[11px] text-slate-500 italic py-1 text-center bg-slate-900/40 rounded-lg">
                            No Box Partitions added. Click "+ Add" to specify custom lengths (e.g. 80cm, 60cm, 45cm).
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {accessories.boxPartitions.map((bp, idx) => (
                              <div
                                key={bp.id}
                                className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold text-slate-500 font-mono">
                                    #{idx + 1}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] text-slate-300 font-medium">Length:</span>
                                    <NumericInput
                                      type="number"
                                      min={10}
                                      max={400}
                                      value={bp.lengthCm}
                                      onChange={(e) => {
                                        const val = Math.max(1, Number(e.target.value));
                                        const updated = (accessories.boxPartitions || []).map((item) =>
                                          item.id === bp.id ? { ...item, lengthCm: val } : item
                                        );
                                        setAccessories((prev) => ({
                                          ...prev,
                                          boxPartitions: updated,
                                        }));
                                      }}
                                      className="w-16 rounded bg-slate-950 border border-slate-700 px-2 py-0.5 text-center text-xs font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-500"
                                    />
                                    <span className="text-[11px] text-slate-400 font-mono">cm</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  {(() => {
                                    const boxRate = accessories.customRates?.boxPartitionRatePerCm ?? 12;
                                    const unitPrice = bp.lengthCm * boxRate;
                                    const itemTotal = unitPrice * bp.qty;
                                    return (
                                      <span className="text-[11px] text-emerald-400 font-mono font-bold">
                                        ₹{itemTotal}
                                        <span className="text-[9px] text-slate-500 font-normal block">
                                          (@ ₹{unitPrice}/unit)
                                        </span>
                                      </span>
                                    );
                                  })()}

                                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = adjustAccessoryQty(accessories.boxPartitions || [], bp.id, -1);
                                        const totalQty = updated.reduce((s, p) => s + p.qty, 0);
                                        setAccessories((prev) => ({
                                          ...prev,
                                          boxPartitions: updated,
                                          boxPartition: totalQty,
                                        }));
                                      }}
                                      className="h-5 w-5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center justify-center font-bold text-xs"
                                    >
                                      -
                                    </button>
                                    <span className="w-5 text-center font-mono font-bold text-cyan-400 text-xs">
                                      {bp.qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = adjustAccessoryQty(accessories.boxPartitions || [], bp.id, 1);
                                        const totalQty = updated.reduce((s, p) => s + p.qty, 0);
                                        setAccessories((prev) => ({
                                          ...prev,
                                          boxPartitions: updated,
                                          boxPartition: totalQty,
                                        }));
                                      }}
                                      className="h-5 w-5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center justify-center font-bold text-xs"
                                    >
                                      +
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = (accessories.boxPartitions || []).filter((item) => item.id !== bp.id);
                                      const totalQty = updated.reduce((s, p) => s + p.qty, 0);
                                      setAccessories((prev) => ({
                                        ...prev,
                                        boxPartitions: updated,
                                        boxPartition: totalQty,
                                      }));
                                    }}
                                    className="text-slate-500 hover:text-rose-400 p-1"
                                    title="Remove this box partition length"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>

                    {/* Split Partition, Louver Design, Check Design, Simple Design — All use Box Partition Formula (Length cm × ₹/cm × Qty) */}
                    {(
                      [
                        {
                          id: 'splitPartition',
                          label: 'Split Partition',
                          listKey: 'splitPartitions',
                          qtyKey: 'splitPartition',
                          rateKey: 'splitPartitionRatePerCm',
                        },
                        {
                          id: 'louverDesign',
                          label: 'Louver Design',
                          listKey: 'louverDesigns',
                          qtyKey: 'louverDesign',
                          rateKey: 'louverDesignRatePerCm',
                        },
                        {
                          id: 'checkDesign',
                          label: 'Check Design',
                          listKey: 'checkDesigns',
                          qtyKey: 'checkDesign',
                          rateKey: 'checkDesignRatePerCm',
                        },
                        {
                          id: 'simpleDesign',
                          label: 'Simple Design',
                          listKey: 'simpleDesigns',
                          qtyKey: 'simpleDesign',
                          rateKey: 'simpleDesignRatePerCm',
                        },
                      ] as const
                    ).map((cfg) => {
                      const entries =
                        (accessories[cfg.listKey] as BoxPartitionItem[] | undefined) || [];
                      const ratePerCm =
                        (accessories.customRates?.[cfg.rateKey] as number | undefined) ??
                        accessories.customRates?.boxPartitionRatePerCm ??
                        12;
                      const isMin = Boolean(minimizedPartitionMaps[cfg.id]);

                      const updateEntries = (updated: BoxPartitionItem[]) => {
                        const totalQty = updated.reduce((s, p) => s + p.qty, 0);
                        setAccessories((prev) => ({
                          ...prev,
                          [cfg.listKey]: updated,
                          [cfg.qtyKey]: totalQty,
                        }));
                      };

                      return (
                        <div
                          key={cfg.id}
                          className="bg-slate-950/80 p-3 rounded-xl border border-indigo-900/40 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-cyan-300">{cfg.label}</span>
                              <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                                <span>₹</span>
                                <NumericInput
                                  type="number"
                                  min={1}
                                  disabled={isPriceEditLocked}
                                  value={ratePerCm}
                                  onChange={(e) =>
                                    handleAccessoryRateChange(cfg.rateKey, Number(e.target.value))
                                  }
                                  className={`w-12 border rounded px-1 text-center font-mono font-bold text-xs focus:outline-none ${
                                    isPriceEditLocked
                                      ? 'bg-slate-950/60 border-slate-800 text-slate-400 cursor-not-allowed'
                                      : 'bg-slate-950 border-cyan-500 text-cyan-300 focus:border-cyan-400'
                                  }`}
                                  title={
                                    isPriceEditLocked
                                      ? 'Click Lock button to unlock rate editing'
                                      : `Edit ${cfg.label} rate per cm`
                                  }
                                />
                                <span>/cm</span>
                                <button
                                  type="button"
                                  onClick={() => setIsPriceEditLocked(!isPriceEditLocked)}
                                  className="ml-0.5 p-0.5 text-slate-500 hover:text-cyan-400"
                                  title={isPriceEditLocked ? 'Unlock price rate editing' : 'Lock price rate'}
                                >
                                  {isPriceEditLocked ? (
                                    <Lock className="h-3 w-3 text-slate-500" />
                                  ) : (
                                    <Unlock className="h-3 w-3 text-amber-400" />
                                  )}
                                </button>
                              </div>
                              {entries.length > 0 && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                                  {entries.length} Lengths
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const defaultLen = entries.length === 0 ? 80 : 50;
                                  const newEntry: BoxPartitionItem = {
                                    id: `${cfg.id}-${Date.now()}-${Math.random().toString(36).substr(2, 3)}`,
                                    lengthCm: defaultLen,
                                    qty: 1,
                                  };
                                  updateEntries([...entries, newEntry]);
                                  setMinimizedPartitionMaps((prev) => ({
                                    ...prev,
                                    [cfg.id]: false,
                                  }));
                                }}
                                className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/40 text-[11px] font-bold flex items-center gap-1"
                              >
                                <Plus className="h-3 w-3" />
                                <span>Add</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setMinimizedPartitionMaps((prev) => ({
                                    ...prev,
                                    [cfg.id]: !isMin,
                                  }))
                                }
                                className="px-2 py-1 rounded-lg bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold flex items-center gap-1"
                                title={isMin ? `Expand ${cfg.label} List` : `Minimize ${cfg.label} List`}
                              >
                                {isMin ? (
                                  <>
                                    <Maximize2 className="h-3 w-3 text-cyan-400" />
                                    <span>Expand</span>
                                  </>
                                ) : (
                                  <>
                                    <Minimize2 className="h-3 w-3 text-indigo-400" />
                                    <span>Minimize</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {isMin ? (
                            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                              <div className="text-[11px] text-slate-300">
                                {entries.length === 0 ? (
                                  <span className="text-slate-500 italic">No {cfg.label} added</span>
                                ) : (
                                  <span>
                                    <strong className="text-cyan-300">
                                      {entries.length} Configured:
                                    </strong>{' '}
                                    {entries.map((p) => `${p.lengthCm}cm (×${p.qty})`).join(', ')}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setMinimizedPartitionMaps((prev) => ({
                                    ...prev,
                                    [cfg.id]: false,
                                  }))
                                }
                                className="text-[10px] text-cyan-400 hover:underline font-semibold"
                              >
                                Edit / View
                              </button>
                            </div>
                          ) : entries.length === 0 ? (
                            <div className="text-[11px] text-slate-500 italic py-1 text-center bg-slate-900/40 rounded-lg">
                              No {cfg.label} added. Click &quot;+ Add&quot; to specify custom lengths (e.g. 80cm, 60cm, 45cm).
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {entries.map((bp, idx) => {
                                const unitPrice = bp.lengthCm * ratePerCm;
                                const itemTotal = unitPrice * bp.qty;
                                return (
                                  <div
                                    key={bp.id}
                                    className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] font-bold text-slate-500 font-mono">
                                        #{idx + 1}
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] text-slate-300 font-medium">
                                          Length:
                                        </span>
                                        <NumericInput
                                          type="number"
                                          min={10}
                                          max={400}
                                          value={bp.lengthCm}
                                          onChange={(e) => {
                                            const val = Math.max(1, Number(e.target.value));
                                            updateEntries(
                                              entries.map((item) =>
                                                item.id === bp.id ? { ...item, lengthCm: val } : item
                                              )
                                            );
                                          }}
                                          className="w-16 rounded bg-slate-950 border border-slate-700 px-2 py-0.5 text-center text-xs font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-500"
                                        />
                                        <span className="text-[11px] text-slate-400 font-mono">cm</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      <span className="text-[11px] text-emerald-400 font-mono font-bold">
                                        ₹{itemTotal}
                                        <span className="text-[9px] text-slate-500 font-normal block">
                                          (@ ₹{unitPrice}/unit)
                                        </span>
                                      </span>

                                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                                        <button
                                          type="button"
                                          onClick={() => updateEntries(adjustAccessoryQty(entries, bp.id, -1))}
                                          className="h-5 w-5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center justify-center font-bold text-xs"
                                        >
                                          -
                                        </button>
                                        <span className="w-5 text-center font-mono font-bold text-cyan-400 text-xs">
                                          {bp.qty}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => updateEntries(adjustAccessoryQty(entries, bp.id, 1))}
                                          className="h-5 w-5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center justify-center font-bold text-xs"
                                        >
                                          +
                                        </button>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateEntries(
                                            entries.filter((item) => item.id !== bp.id)
                                          )
                                        }
                                        className="text-slate-500 hover:text-rose-400 p-1"
                                        title={`Remove this ${cfg.label} length`}
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Line Item Quantity
                </label>
                <div className="flex items-center gap-3">
                  <NumericInput
                    ref={qtyInputRef}
                    type="number"
                    min={1}
                    max={500}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-24 rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2 text-sm font-bold text-white text-center focus:border-cyan-500 focus:outline-none"
                  />
                  <span className="text-xs text-slate-400">Units required for quotation</span>
                </div>
              </div>
            </div>
          </div>
          )}

        </form>
      )}

      {/* Keyboard Shortcut Settings Modal */}
      <QuickCalculator
        isOpen={showQuickCalculator}
        onClose={() => setShowQuickCalculator(false)}
        onSendToNotepad={(line) => {
          setNotepadText((prev) => (prev.trim() ? `${prev}\n${line}` : line));
          setShowNotepad(true);
          setNotepadMinimized(false);
        }}
      />

      {showNotepad && (
        <div className="fixed bottom-4 right-4 z-50 w-[340px] sm:w-[400px] rounded-2xl bg-slate-950 border border-amber-500/40 shadow-2xl shadow-black/60 overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
              <StickyNote className="h-4 w-4 text-amber-400" />
              <span>Quick Notepad</span>
              <span className="text-[10px] font-normal text-slate-400">
                (Auto-saved)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!notepadText) return;
                  navigator.clipboard?.writeText(notepadText);
                  setNotepadCopied(true);
                  setTimeout(() => setNotepadCopied(false), 1500);
                }}
                disabled={!notepadText}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-cyan-300 disabled:opacity-40 transition-colors"
                title="Copy notes"
              >
                {notepadCopied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (notepadText && window.confirm('Clear all notes?')) {
                    setNotepadText('');
                  }
                }}
                disabled={!notepadText}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-rose-400 disabled:opacity-40 transition-colors"
                title="Clear notes"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setNotepadMinimized((prev) => !prev)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                title={notepadMinimized ? 'Expand Notepad' : 'Minimize Notepad'}
              >
                {notepadMinimized ? (
                  <Maximize2 className="h-3.5 w-3.5" />
                ) : (
                  <Minimize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowNotepad(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                title="Close Notepad"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {!notepadMinimized && (
            <div className="p-3 space-y-2.5">
              {/* Action bar: Save, + New, Saved (count) */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!notepadText.trim()}
                    onClick={() => {
                      const trimmed = notepadText.trim();
                      if (!trimmed) return;
                      const firstLine =
                        trimmed.split('\n').find((l) => l.trim())?.trim().slice(0, 40) || 'Untitled Note';
                      const now = new Date().toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      if (activeNoteId) {
                        setSavedNotes((prev) =>
                          prev.map((n) =>
                            n.id === activeNoteId
                              ? { ...n, title: firstLine, content: notepadText, updatedAt: now }
                              : n
                          )
                        );
                      } else {
                        const newId = `note-${Date.now()}`;
                        setSavedNotes((prev) => [
                          { id: newId, title: firstLine, content: notepadText, updatedAt: now },
                          ...prev,
                        ]);
                        setActiveNoteId(newId);
                      }
                      setNotepadSavedFlash(true);
                      setTimeout(() => setNotepadSavedFlash(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold disabled:opacity-40 transition-colors"
                    title="Save note to Saved Notes list"
                  >
                    {notepadSavedFlash ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>Saved!</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-3 w-3" />
                        <span>{activeNoteId ? 'Update' : 'Save'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotepadText('');
                      setActiveNoteId(null);
                      setShowSavedNotesList(false);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold transition-colors"
                    title="Start a new blank note"
                  >
                    <Plus className="h-3 w-3" />
                    <span>New</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSavedNotesList((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                    showSavedNotesList
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                  title="View saved notes"
                >
                  <Bookmark className="h-3 w-3" />
                  <span>Saved ({savedNotes.length})</span>
                </button>
              </div>

              {showSavedNotesList ? (
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-0.5">
                  {savedNotes.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      No saved notes yet. Write something and click <span className="text-emerald-400 font-semibold">Save</span>.
                    </div>
                  ) : (
                    savedNotes.map((note) => (
                      <div
                        key={note.id}
                        className={`flex items-start justify-between gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                          activeNoteId === note.id
                            ? 'bg-amber-500/10 border-amber-500/50'
                            : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                        }`}
                        onClick={() => {
                          setNotepadText(note.content);
                          setActiveNoteId(note.id);
                          setShowSavedNotesList(false);
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {note.title}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">
                            {note.content.replace(/\n+/g, ' · ')}
                          </div>
                          <div className="text-[9px] text-slate-500 mt-1">{note.updatedAt}</div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSavedNotes((prev) => prev.filter((n) => n.id !== note.id));
                            if (activeNoteId === note.id) setActiveNoteId(null);
                          }}
                          className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors shrink-0"
                          title="Delete saved note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <>
                  <textarea
                    value={notepadText}
                    onChange={(e) => setNotepadText(e.target.value)}
                    rows={9}
                    placeholder="Write measurements, client notes, or rough calculations here..."
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-amber-500/70 focus:outline-none p-3 text-xs text-slate-100 placeholder:text-slate-500 resize-y font-mono leading-relaxed"
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                    <span>{notepadText.length} chars</span>
                    <span>{notepadText ? `${notepadText.split('\n').length} lines` : 'Empty'}</span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {showShortcutsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-950 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-extrabold text-sm">
                <Keyboard className="h-4 w-4 text-cyan-400" />
                <span>Shortcut Key Settings</span>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <ShortcutSettingsPanel variant="dark" />
            </div>
          </div>
        </div>
      )}

      {/* Full Modal for Partition Configuration & Calculation Summary */}
      <PartitionConfigModal
        isOpen={showPartitionModal}
        onClose={() => setShowPartitionModal(false)}
        series={liveCalculation.matchedCatalogCode}
        width={width}
        height={height}
        columnsCount={panelCount}
        rate={fertechPoliRate}
        currentColumns={fertechColumns}
        onApply={(configuredCols) => {
          setFertechColumns(configuredCols);
          setFertechHasPartition(true);
        }}
      />
    </div>
  );
};
