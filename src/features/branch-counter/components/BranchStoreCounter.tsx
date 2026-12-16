"use client";

import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Search, Plus, Trash2, ExternalLink, QrCode, Banknote } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  branchStoreOrdersApi,
  type BranchStoreCollectMethod,
  type BranchStoreMenuItem,
} from "@/lib/api/branch-store-orders.api";
import { apiErrorMessage } from "@/lib/api/error-message";

type CartLine = {
  key: string;
  foodItemId: string;
  foodItemVariantId?: string;
  name: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
};

export function BranchStoreCounter() {
  const [search, setSearch] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [collectMethod, setCollectMethod] = React.useState<BranchStoreCollectMethod>("COUNTER_CASH");
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [resultOpen, setResultOpen] = React.useState(false);
  const [lastResult, setLastResult] = React.useState<Awaited<
    ReturnType<typeof branchStoreOrdersApi.placeOrder>
  > | null>(null);

  const menuQuery = useQuery({
    queryKey: ["branch-store-menu", search],
    queryFn: () => branchStoreOrdersApi.getMenu(search.trim() || undefined),
  });

  const quoteMutation = useMutation({
    mutationFn: () =>
      branchStoreOrdersApi.quote(
        cart.map((l) => ({
          foodItemId: l.foodItemId,
          foodItemVariantId: l.foodItemVariantId,
          quantity: l.quantity,
        })),
      ),
  });

  React.useEffect(() => {
    if (cart.length === 0) return;
    const t = setTimeout(() => quoteMutation.mutate(), 300);
    return () => clearTimeout(t);
  }, [cart]);

  const placeMutation = useMutation({
    mutationFn: () =>
      branchStoreOrdersApi.placeOrder({
        customerPhone: phone.trim(),
        customerName: customerName.trim() || undefined,
        collectMethod,
        items: cart.map((l) => ({
          foodItemId: l.foodItemId,
          foodItemVariantId: l.foodItemVariantId,
          quantity: l.quantity,
        })),
      }),
    onSuccess: (data) => {
      setLastResult(data);
      setResultOpen(true);
      setCart([]);
      toast.success(
        data.order?.orderNumber
          ? `Order ${data.order.orderNumber} created`
          : "Payment started — complete on customer device",
      );
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, "Could not place order")),
  });

  const addItem = (item: BranchStoreMenuItem, variant?: { id: string; name: string; unitPrice: number }) => {
    const key = `${item.id}:${variant?.id ?? "base"}`;
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          key,
          foodItemId: item.id,
          foodItemVariantId: variant?.id,
          name: item.name,
          variantName: variant?.name,
          quantity: 1,
          unitPrice: variant?.unitPrice ?? item.unitPrice,
        },
      ];
    });
  };

  const onAddClick = (item: BranchStoreMenuItem) => {
    if (item.hasVariants && item.variants.length > 0) {
      const v = item.variants[0];
      if (item.variants.length === 1) {
        addItem(item, v);
        return;
      }
      const name = window.prompt(
        `Choose variant:\n${item.variants.map((x, i) => `${i + 1}. ${x.name} (₹${x.unitPrice})`).join("\n")}\nEnter number:`,
      );
      const n = Number(name);
      if (n >= 1 && n <= item.variants.length) addItem(item, item.variants[n - 1]);
      return;
    }
    addItem(item);
  };

  const grandTotal =
    quoteMutation.data?.pricing?.grandTotal ??
    cart.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

  return (
    <div className="min-h-screen bg-muted/30">
      <Header title="Store counter" subtitle="Staff pickup orders · tagged BRANCH_COUNTER for finance" />
      <div className="p-4 md:p-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              Menu
              <Badge variant="secondary">Pickup</Badge>
            </CardTitle>
            <div className="relative mt-2">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Search items…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[min(60vh,520px)] pr-3">
              {menuQuery.isLoading && <p className="text-sm text-muted-foreground">Loading menu…</p>}
              {menuQuery.data?.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      ₹{item.unitPrice}
                      {item.hasVariants ? " · variants" : ""}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => onAddClick(item)}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </div>
              ))}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer & payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Name (optional)</Label>
              <Input id="name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <Label>Payment</Label>
            <div className="grid gap-2">
              {(
                [
                  { value: "COUNTER_CASH" as const, label: "Pay at counter", icon: Banknote },
                  { value: "PAYMENT_LINK" as const, label: "Payment link", icon: ExternalLink },
                  { value: "UPI_QR" as const, label: "UPI QR", icon: QrCode },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <Button
                  key={value}
                  type="button"
                  variant={collectMethod === value ? "default" : "outline"}
                  className="justify-start"
                  onClick={() => setCollectMethod(value)}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {label}
                </Button>
              ))}
            </div>

            <div className="border rounded-md p-2 space-y-1 max-h-40 overflow-y-auto">
              {cart.length === 0 && (
                <p className="text-sm text-muted-foreground">Cart is empty</p>
              )}
              {cart.map((line) => (
                <div key={line.key} className="flex justify-between text-sm gap-2">
                  <span>
                    {line.quantity}× {line.name}
                    {line.variantName ? ` (${line.variantName})` : ""}
                  </span>
                  <div className="flex items-center gap-1">
                    <span>₹{(line.unitPrice * line.quantity).toFixed(0)}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => setCart((c) => c.filter((x) => x.key !== line.key))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-lg font-semibold">Total: ₹{grandTotal.toFixed(2)}</p>

            <Button
              className="w-full"
              disabled={cart.length === 0 || phone.trim().length < 10 || placeMutation.isPending}
              onClick={() => placeMutation.mutate()}
            >
              {placeMutation.isPending ? "Placing…" : "Place store order"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Orders are saved with <code>salesChannel=BRANCH_COUNTER</code> (vs customer app). Online link/QR
              creates the kitchen ticket after payment.
            </p>
          </CardContent>
        </Card>
      </div>

      <PaymentResultDialog open={resultOpen} onOpenChange={setResultOpen} result={lastResult} />
    </div>
  );
}

function PaymentResultDialog({
  open,
  onOpenChange,
  result,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  result: Awaited<ReturnType<typeof branchStoreOrdersApi.placeOrder>> | null;
}) {
  const [orderNo, setOrderNo] = React.useState<string | null>(null);

  React.useEffect(() => {
    setOrderNo(result?.order?.orderNumber ?? null);
  }, [result]);

  React.useEffect(() => {
    if (!open || !result?.checkoutSessionId || result.order?.orderNumber) return;
    if (result.storeCollectMethod === "COUNTER_CASH") return;

    let cancelled = false;
    const poll = async () => {
      for (let i = 0; i < 40 && !cancelled; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        try {
          const status = await branchStoreOrdersApi.paymentStatus(result.checkoutSessionId);
          const order = status.order as { orderNumber?: string } | null;
          if (order?.orderNumber) {
            setOrderNo(order.orderNumber);
            toast.success(`Payment received — ${order.orderNumber}`);
            break;
          }
        } catch {
          /* keep polling */
        }
      }
    };
    void poll();
    return () => {
      cancelled = true;
    };
  }, [open, result]);

  if (!result) return null;

  const qrContent = result.qr?.qrImageContent;
  const qrUrl = result.qr?.qrImageUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{orderNo ? `Order ${orderNo}` : "Awaiting payment"}</DialogTitle>
          <DialogDescription>
            Amount ₹{result.amountPayable} · Branch counter · {result.storeCollectMethod}
          </DialogDescription>
        </DialogHeader>
        {result.paymentLinkUrl && (
          <Button asChild className="w-full">
            <a href={result.paymentLinkUrl} target="_blank" rel="noreferrer">
              Open payment link
            </a>
          </Button>
        )}
        {result.paymentLinkUrl && (
          <p className="text-xs break-all text-muted-foreground">{result.paymentLinkUrl}</p>
        )}
        {(qrUrl || qrContent) && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-medium">Scan UPI QR</p>
            {qrContent && qrContent.startsWith("data:") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrContent} alt="UPI QR" className="w-56 h-56 object-contain" />
            ) : qrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrUrl} alt="UPI QR" className="w-56 h-56 object-contain" />
            ) : null}
          </div>
        )}
        {result.storeCollectMethod === "COUNTER_CASH" && orderNo && (
          <p className="text-sm">Kitchen ticket created. Collect payment before handover.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}