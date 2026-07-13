"use client";

import { Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { GuestCounter } from "@/components/reservas/GuestCounter";
import { PaymentMethodSelector } from "@/components/ventas/PaymentMethodSelector";
import {
  MENU_PRODUCTS,
  cartLineTotal,
  type CartLineItem,
  type Order,
  type PaymentMethod,
} from "@/components/ventas/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type SaleCartModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formatMoney: (amount: number) => string;
  onConfirm: (payload: {
    items: CartLineItem[];
    payment: PaymentMethod;
    reference: string;
    total: number;
  }) => Promise<Order>;
};

function emptyCartState() {
  return {
    selectedProductId: MENU_PRODUCTS[0]?.id ?? "",
    quantity: 1,
    cart: [] as CartLineItem[],
    payment: "Tarjeta" as PaymentMethod,
    reference: "",
  };
}

export function SaleCartModal({ open, onOpenChange, formatMoney, onConfirm }: SaleCartModalProps) {
  const [selectedProductId, setSelectedProductId] = useState(MENU_PRODUCTS[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>("Tarjeta");
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initial = emptyCartState();
    setSelectedProductId(initial.selectedProductId);
    setQuantity(initial.quantity);
    setCart(initial.cart);
    setPayment(initial.payment);
    setReference(initial.reference);
    setSaving(false);
  }, [open]);

  const productOptions = useMemo(
    () => MENU_PRODUCTS.map((p) => ({ value: p.id, label: p.name })),
    [],
  );

  const selectedProduct = useMemo(
    () => MENU_PRODUCTS.find((p) => p.id === selectedProductId) ?? MENU_PRODUCTS[0],
    [selectedProductId],
  );

  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + cartLineTotal(item), 0), [cart]);

  const addToCart = () => {
    if (!selectedProduct) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === selectedProduct.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === selectedProduct.id
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }
      return [
        ...prev,
        {
          id: `${selectedProduct.id}-${Date.now()}`,
          productId: selectedProduct.id,
          name: selectedProduct.name,
          quantity,
          unitPrice: selectedProduct.price,
        },
      ];
    });
    setQuantity(1);
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleConfirm = async () => {
    if (cart.length === 0 || saving) return;
    setSaving(true);
    try {
      // TODO: POST /api/ventas cuando el backend esté listo
      await onConfirm({ items: cart, payment, reference: reference.trim(), total: subtotal });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-4xl flex-col overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle>Nueva venta</DialogTitle>
          <DialogDescription>Agrega los productos y confirma el método de pago.</DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 gap-8 overflow-hidden md:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-border/80 bg-background/40 p-5 md:overflow-y-auto">
            <h3 className="text-sm font-semibold">Agregar productos</h3>
            <div className="space-y-2">
              <Label htmlFor="sale-product">Producto</Label>
              <Select
                id="sale-product"
                value={selectedProductId}
                onValueChange={setSelectedProductId}
                options={productOptions}
              />
            </div>
            {selectedProduct ? (
              <p className="text-sm text-muted">
                Precio unitario:{" "}
                <span className="font-medium text-foreground">{formatMoney(selectedProduct.price)}</span>
              </p>
            ) : null}
            <GuestCounter value={quantity} onChange={setQuantity} min={1} max={99} label="Cantidad" />
            <Button type="button" variant="secondary" className="w-full gap-2" onClick={addToCart}>
              <Plus className="h-4 w-4" />
              Agregar al pedido
            </Button>
          </div>

          <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-background/40 p-5">
            <h3 className="shrink-0 text-sm font-semibold">Resumen del pedido</h3>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto py-2">
              {cart.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Aún no hay productos en el pedido.</p>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-sm">
                    <div className="flex min-w-0 flex-1 items-baseline gap-1">
                      <span className="truncate font-medium">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="flex-1 border-b border-dotted border-border/70" aria-hidden />
                      <span className="shrink-0 tabular-nums">{formatMoney(cartLineTotal(item))}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted hover:text-red-600 dark:hover:text-red-400"
                      aria-label={`Quitar ${item.name}`}
                      onClick={() => removeFromCart(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>

            <div className="shrink-0 space-y-4 border-t border-border pt-3">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatMoney(subtotal)}</span>
                </div>
                <p className="text-xs text-muted">ITBIS incluido</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-base font-semibold">TOTAL</span>
                  <span className="text-2xl font-semibold tabular-nums">{formatMoney(subtotal)}</span>
                </div>
              </div>

              <PaymentMethodSelector value={payment} onChange={setPayment} />

              <div className="space-y-2">
                <Label htmlFor="sale-reference">Mesa o referencia</Label>
                <Input
                  id="sale-reference"
                  placeholder="Ej. Mesa 4, Para llevar, Juan…"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t border-border pt-4 sm:flex-col">
          <Button
            type="button"
            className="w-full"
            disabled={cart.length === 0 || saving}
            onClick={handleConfirm}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Procesando…
              </>
            ) : (
              `Confirmar venta — ${formatMoney(subtotal)}`
            )}
          </Button>
          <Button type="button" variant="outline" className="w-full sm:max-w-none" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
