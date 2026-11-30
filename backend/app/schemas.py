from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import model_validator, BaseModel as PydanticBaseModel, ConfigDict, Field, AliasChoices, field_validator

class BaseModel(PydanticBaseModel):
    model_config = ConfigDict(allow_inf_nan=False, str_strip_whitespace=True, populate_by_name=True)

# Currency input: exact shillings with at most two decimal places.
MoneyIn = Annotated[Decimal, Field(max_digits=14, decimal_places=2)]

Role = Literal["waiter", "cashier", "manager", "director", "store_manager", "carwash_manager"]  # no kitchen account (Majid, 2026-11-25)
PaymentMethod = Literal["cash", "m-pesa"]

class LoginIn(BaseModel):
    username: str
    password: str
    role: Role | None = None
class PinLoginIn(BaseModel):
    pin: str = Field(pattern=r"^[0-9]{4,6}$")
class RefreshIn(BaseModel): refresh_token: str
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=80)
    password: str = Field(min_length=8, max_length=128)
    role: Role
    full_name: str | None = None
    department_id: int | None = None
    branch_id: int | None = None
    pin: str | None = Field(default=None, pattern=r"^[0-9]{4,6}$")  # waiters only: 4-6 digits for the till
class UserUpdate(BaseModel):
    department_id: int | None = None
    branch_id: int | None = None
    full_name: str | None = None
    role: Role | None = None
    active: bool | None = None
    password: str | None = Field(default=None, min_length=8, max_length=128)
    pin: str | None = Field(default=None, pattern=r"^([0-9]{4,6})?$")  # "" removes the PIN

class MenuDetails(BaseModel):
    description: str | None = Field(default=None, max_length=500)
    image_url: str | None = Field(default=None, max_length=500)
    tax_rate: Literal[16] = 16

    @field_validator("image_url")
    @classmethod
    def valid_image(cls, value):
        from urllib.parse import urlparse
        import re
        if not value: return None
        parsed = urlparse(value)
        if (parsed.scheme in {"https", "http"} and parsed.netloc and not parsed.username and not parsed.password) or re.fullmatch(r"/api/menu-images/[a-f0-9]{32}", value):
            return value
        raise ValueError("Use an HTTP(S) image URL or upload a food photo")

class MenuImageUpload(BaseModel):
    data: str = Field(max_length=2800000)

class MenuCreate(MenuDetails):
    name: str = Field(min_length=1); price: MoneyIn = Field(gt=0); category_id: int; department_id: int; active: bool = True
class MenuUpdate(MenuDetails):
    name: str | None = Field(default=None, min_length=1); price: MoneyIn | None = Field(default=None, gt=0)
    category_id: int | None = None; department_id: int | None = None; active: bool | None = None
class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: str | None = None
    is_active: bool = True
class DepartmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    is_active: bool = True
    printer_ip: str | None = None
    printer_port: int = Field(default=9100, ge=1, le=65535)

class OrderLineIn(BaseModel): menu_item_id: int; quantity: int = Field(gt=0, le=100)
class OrderCreate(BaseModel):
    table_id: int | None = Field(default=None, gt=0)
    order_type: Literal["dine_in", "takeaway"] = "dine_in"
    items: list[OrderLineIn] = Field(min_length=1, max_length=100)
    customer: str | None = Field(default=None, max_length=120)
    notes: str | None = None

    @model_validator(mode="after")
    def table_matches_type(self):
        if self.order_type == "dine_in" and self.table_id is None:
            raise ValueError("Select a table, or make this a takeaway order.")
        if self.order_type == "takeaway" and self.table_id is not None:
            raise ValueError("Takeaway orders have no table.")
        return self
class OrderUpdate(BaseModel):
    status: Literal["pending", "printed", "ready", "payment_pending", "cleared", "completed"] = Field(validation_alias=AliasChoices("status", "new_status"))
class PaymentCreate(BaseModel):
    tendered_amount: MoneyIn | None = Field(default=None, ge=0)
    expected_version: int | None = Field(default=None, ge=1)
    method: PaymentMethod
    amount: MoneyIn = Field(gt=0)
    reference: str | None = Field(default=None, validation_alias=AliasChoices("reference", "reference_number"))
    notes: str | None = None
    part_payment: bool = False  # pays only part of the bill; the rest is paid separately

class IngredientCreate(BaseModel):
    name: str; unit: str; min_level: float = Field(ge=0); current_stock: float = Field(default=0, ge=0)
    description: str | None = None
    reorder_quantity: float = Field(default=0, ge=0)
    cost_per_unit: float = Field(default=0, ge=0)
class IngredientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = None
    min_level: float | None = Field(default=None, ge=0)
    reorder_quantity: float | None = Field(default=None, ge=0)
    cost_per_unit: float | None = Field(default=None, ge=0)
    is_active: bool | None = None
class PackInput(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    factor: float = Field(gt=0, le=1000000)
class StockChange(BaseModel): ingredient_id: int; quantity: float = Field(ge=0); reason: str | None = None

class CarWashCreate(BaseModel):
    vehicle_plate: str = Field(min_length=3, max_length=20)
    payment_method: PaymentMethod; amount: MoneyIn = Field(gt=0); notes: str | None = None
    payment_status: Literal["pending", "completed"] = "completed"
    bay_id: int | None = None
    service_id: int | None = None
    vehicle_type: str | None = None
    mpesa_reference: str | None = None
    attendant_id: int | None = None
    pay_later: bool = False  # M-Pesa: the customer pays to the Paybill; confirm the receipt afterwards
    @field_validator("vehicle_plate")
    @classmethod
    def normalize_plate(cls, value: str): return " ".join(value.upper().split())

class PrinterConfig(BaseModel):
    department_id: int
    printer_ip: str
    printer_port: int = Field(default=9100, ge=1, le=65535)

class BranchPrinterIn(BaseModel):
    branch_id: int = Field(gt=0)
    department_id: int = Field(gt=0)
    printer_ip: str = Field(min_length=7, max_length=80)
    printer_port: int = Field(default=9100, ge=1, le=65535)

    @field_validator("printer_ip")
    @classmethod
    def lan_address(cls, value):
        import ipaddress
        try:
            address = ipaddress.ip_address(value.strip())
        except ValueError:
            raise ValueError("Enter the printer's IP address, e.g. 192.168.1.50.") from None
        if not address.is_private or address.is_loopback or address.is_unspecified:
            raise ValueError("The printer must have a local network (LAN) address.")
        return str(address)

class BayCreate(BaseModel):
    bay_number: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=80)
    is_active: bool = True

class WashServiceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None
    price: MoneyIn = Field(gt=0)
    duration_minutes: int = Field(default=30, gt=0)
    is_active: bool = True

class BayUpdate(BaseModel):
    bay_number: int | None = Field(default=None, gt=0)
    name: str | None = Field(default=None, min_length=1, max_length=80)
    is_active: bool | None = None

class WashServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = None
    price: MoneyIn | None = Field(default=None, gt=0)
    duration_minutes: int | None = Field(default=None, gt=0)
    is_active: bool | None = None

class AttendantCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=30)

class AttendantUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=30)
    is_active: bool | None = None

class WashProgress(BaseModel):
    status: Literal["washing", "done"]
    attendant_id: int | None = None

class TableCreate(BaseModel):
    number: int = Field(gt=0, le=9999)
    is_active: bool = True

class TableUpdate(BaseModel):
    is_active: bool

class OrderAddition(BaseModel):
    expected_version: int = Field(ge=1)
    items: list[OrderLineIn] = Field(min_length=1, max_length=100)
    notes: str | None = Field(default=None, max_length=1000)

class RemovalLine(BaseModel):
    order_item_id: int = Field(gt=0)
    quantity: int = Field(gt=0)

class SplitBill(BaseModel):
    expected_version: int = Field(ge=1)
    items: list[RemovalLine] = Field(min_length=1, max_length=100)
    customer: str | None = Field(default=None, max_length=120)

class ChangeCreate(BaseModel):
    expected_version: int = Field(ge=1)
    kind: Literal["remove", "cancel"]
    items: list[RemovalLine] = Field(default_factory=list, max_length=100)
    reason: str = Field(min_length=3, max_length=1000)

class ChangeDecision(BaseModel):
    expected_version: int = Field(ge=1)
    decision: Literal["approved", "rejected"]
    reason: str = Field(default="", max_length=1000)

