import { Controller, Get, HttpException, Param, ParseUUIDPipe, Res } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { Response } from "express";
import { Public } from "../common/decorators/public.decorator";
import { PublicApiService } from "../public-api/public-api.service";
import {
  absoluteMediaUrl,
  offerShareUrl,
  publicAppUrl,
  shareBaseUrl,
  storeShareUrl,
} from "./share-links";
import { renderSharePage, SharePageContent } from "./share-page";

type OfferDetail = Awaited<ReturnType<PublicApiService["offerDetail"]>>;
type StoreDetail = Awaited<ReturnType<PublicApiService["storeDetail"]>>;

function money(value: unknown): string | null {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? `${number.toLocaleString("en-US")} د.ل` : null;
}

/** "31 يناير 2027": reads correctly inside right-to-left text. */
export function arabicDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ar-LY-u-nu-latn", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function offerDiscountLine(offer: Pick<OfferDetail, "displayDiscountLabel" | "discountType" | "discountValue" | "priceBefore" | "priceAfter">): string | null {
  if (offer.displayDiscountLabel) return offer.displayDiscountLabel;
  const before = money(offer.priceBefore);
  const after = money(offer.priceAfter);
  if (before && after) return `بدلاً من ${before} الآن ${after}`;
  if (after) return `بسعر ${after}`;
  const value = Number(offer.discountValue);
  if (offer.discountType === "percentage" && value > 0) return `خصم ${value}%`;
  if (offer.discountType === "fixed" && value > 0) return `خصم ${value} د.ل`;
  return null;
}

@ApiExcludeController()
@Public()
@Controller("share")
export class ShareController {
  constructor(private readonly publicApi: PublicApiService) {}

  @Get("offers/:id")
  async offer(@Param("id", new ParseUUIDPipe()) id: string, @Res() response: Response) {
    let offer: OfferDetail;
    try {
      offer = await this.publicApi.offerDetail(id);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 404) {
        return this.send(response, 404, this.unavailable("هذا العرض لم يعد متاحاً"));
      }
      throw error;
    }
    const storeName = offer.store?.nameAr ?? "";
    const discount = offerDiscountLine(offer);
    const paused = offer.status === "paused";
    const content: SharePageContent = {
      title: offer.title,
      description: [discount, storeName ? `لدى ${storeName}` : null, "اكتشفه على أفاريو"]
        .filter(Boolean)
        .join(" · "),
      facts: [
        paused ? "العرض متوقف مؤقتاً الآن" : "",
        storeName ? `المتجر: ${storeName}` : "",
        offer.branch?.name ? `الفرع: ${offer.branch.name}` : "",
        `ساري حتى ${arabicDate(offer.endDate)}`,
        offer.description ?? "",
      ],
      imageUrl: absoluteMediaUrl(offer.imageUrl) ?? absoluteMediaUrl(offer.store?.logoImageUrl),
      canonicalUrl: shareBaseUrl() ? offerShareUrl(offer.id) : null,
      appUrl: publicAppUrl(),
      deepLink: offer.deepLink ?? null,
    };
    return this.send(response, 200, renderSharePage(content));
  }

  @Get("stores/:id")
  async store(@Param("id", new ParseUUIDPipe()) id: string, @Res() response: Response) {
    let store: StoreDetail;
    try {
      store = await this.publicApi.storeDetail(id);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 404) {
        return this.send(response, 404, this.unavailable("هذا المتجر غير متاح حالياً"));
      }
      throw error;
    }
    const offerCount = Number(store.activeOfferCount ?? 0);
    const content: SharePageContent = {
      title: store.nameAr,
      description: [
        store.category?.nameAr ?? null,
        offerCount > 0 ? `عروض نشطة: ${offerCount}` : null,
        "على أفاريو",
      ]
        .filter(Boolean)
        .join(" · "),
      facts: [store.address ?? "", store.openingHours ? `ساعات العمل: ${store.openingHours}` : "", store.description ?? ""],
      imageUrl: absoluteMediaUrl(store.coverImageUrl) ?? absoluteMediaUrl(store.logoImageUrl),
      canonicalUrl: shareBaseUrl() ? storeShareUrl(store.id) : null,
      appUrl: publicAppUrl(),
      deepLink: `affario://stores/${store.id}`,
    };
    return this.send(response, 200, renderSharePage(content));
  }

  private unavailable(title: string): string {
    return renderSharePage({
      title,
      description: "تصفح أحدث العروض في طرابلس على أفاريو",
      facts: [],
      imageUrl: null,
      canonicalUrl: null,
      appUrl: publicAppUrl(),
      deepLink: null,
      unavailable: true,
    });
  }

  private send(response: Response, status: number, html: string) {
    response
      .status(status)
      .setHeader("Content-Type", "text/html; charset=utf-8")
      // Inline styles and remote images only; no scripts.
      .setHeader(
        "Content-Security-Policy",
        "default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      )
      .setHeader("Cache-Control", "public, max-age=300")
      .send(html);
  }
}
