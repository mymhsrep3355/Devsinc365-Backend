import { getAccessToken } from "../middleware/token.js";

const toIsoDate = (d) => {
    if (!d) return undefined;
    if (/\d{4}-\d{2}-\d{2}T/.test(d)) return d;
    return `${d}T00:00:00Z`;
};

const clean = (o) =>
    Object.fromEntries(
        Object.entries(o || {}).filter(([, v]) => v !== "" && v !== null && v !== undefined)
    );


const buildPoHeader = (src) => {

    const hasLocation =
        !!src.DeliveryAddressLocationId || !!src.deliveryAddressLocationId;

    const base = {

        dataAreaId: src.dataAreaId || "usmf",

        OrderVendorAccountNumber:
            src.OrderVendorAccountNumber || src.orderVendorAccountNumber,
        InvoiceVendorAccountNumber:
            src.InvoiceVendorAccountNumber || src.invoiceVendorAccountNumber,
        DeliveryModeId: src.DeliveryModeId || src.deliveryModeId,
        DeliveryAddressLocationId:
            src.DeliveryAddressLocationId || src.deliveryAddressLocationId || "000001098",
        PurchaseOrderName: src.PurchaseOrderName || src.purchaseOrderName,
        RequestedDeliveryDate: toIsoDate(
            src.RequestedDeliveryDate || src.requestedDeliveryDate
        ),
        CurrencyCode: src.CurrencyCode || src.currencyCode,
        InvoiceType: src.InvoiceType || src.invoiceType,
        VendorPaymentMethodName:
            src.VendorPaymentMethodName || src.vendorPaymentMethodName,
        DefaultReceivingSiteId:
            src.DefaultReceivingSiteId || src.defaultReceivingSiteId,
        PaymentTermsName: src.PaymentTermsName || src.paymentTermsName,
        DeliveryTermsId: src.DeliveryTermsId || src.deliveryTermsId,
    };

    if (hasLocation) {
        base.DeliveryAddressLocationId =
            src.DeliveryAddressLocationId || src.deliveryAddressLocationId;
    } else {
        base.DeliveryAddressStreet =
            src.DeliveryAddressStreet || src.deliveryAddressStreet;
        base.DeliveryAddressCity =
            src.DeliveryAddressCity || src.deliveryAddressCity;
        base.DeliveryAddressCountyId =
            src.DeliveryAddressCountyId || src.deliveryAddressCountyId;
        base.DeliveryAddressZipCode =
            src.DeliveryAddressZipCode || src.deliveryAddressZipCode;
        base.FormattedDeliveryAddress =
            src.FormattedDeliveryAddress || src.formattedDeliveryAddress;
    }

    return clean(base);
};


const readErrorBody = async (res) => {
    const ct = res.headers.get("content-type") || "";
    try {
        if (ct.includes("application/json")) return await res.json();
        return await res.text();
    } catch {
        return "<unable to read error body>";
    }
};
// create purchase order
export const createPurchaseOrder = async (req, res) => {
    try {
        const token = await getAccessToken();

        const company = process.env.D365_COMPANY || "usmf";
        const d365Base = process.env.D365_URL;
        if (!d365Base) {
            return res.status(500).json({ error: "D365_URL is not configured" });
        }

        const payload = buildPoHeader({ ...req.body, dataAreaId: company });

        const required = [
            "DeliveryModeId",
            "OrderVendorAccountNumber",
            "PurchaseOrderName",
            "RequestedDeliveryDate",
            // "DeliveryAddressCountryRegionId",
            // "DeliveryAddressCountyId",
            // "DeliveryAddressZipCode",
            "DeliveryTermsId",
            "CurrencyCode",
            "DeliveryAddressLocationId",
            "InvoiceVendorAccountNumber",
            // "DeliveryAddressStreet",
            "PaymentTermsName",
            "DefaultReceivingSiteId",
            // "FormattedDeliveryAddress",
        ];
        // const required = ["OrderVendorAccountNumber", "PurchaseOrderName", "RequestedDeliveryDate", "CurrencyCode"];
        const missing = required.filter((k) => !payload[k]);
        if (missing.length) {
            return res.status(400).json({
                error: "Missing required fields for PO header",
                details: { missing, payloadPreview: payload },
            });
        }

        const url = `${d365Base}data/PurchaseOrderHeadersV2`;
        const headerRes = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                Accept: "application/json",
                "OData-Version": "4.0",
                "OData-MaxVersion": "4.0",
                Prefer: "return=representation",
            },
            body: JSON.stringify(payload),
        });

        if (!headerRes.ok) {
            const d365Err = await readErrorBody(headerRes);
            console.error("D365 create header failed:", d365Err);
            return res.status(headerRes.status).json({
                error: "Failed to create PO Header",
                d365: d365Err,
            });
        }

        const createdHeader = await headerRes.json();
        const poNumber = createdHeader.PurchaseOrderNumber;
        return res.status(200).json({
            message: "Purchase Order Created",
            data: createdHeader,
            poNumber,
        });
    } catch (err) {
        console.error("Server exception in createPurchaseOrder:", err);
        return res.status(500).json({ error: "Server Error", details: err.message });
    }
};
//get PO by id 

export const getPurchaseOrderByNumber = async (req, res) => {
    try {
        const { poNumber } = req.params;

        if (!poNumber) {
            return res.status(400).json({ error: "Missing Purchase Order Number" });
        }

        const token = await getAccessToken();
        const d365Base = process.env.D365_URL;

        const url = `${d365Base}data/PurchaseOrderHeadersV2/?cross-company=true&$filter=PurchaseOrderNumber eq '${poNumber}' and dataAreaId eq 'USMF'`;

        console.log("Requesting D365 with URL:", url);

        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });

        const text = await response.text();
        console.log("Raw response from D365:", text);

        const data = JSON.parse(text);

        if (!data || !data.value || data.value.length === 0) {
            return res.status(404).json({ error: "Purchase Order not found" });
        }

        return res.json({ data: data.value[0] });

    } catch (err) {
        console.error("Error fetching PO:", err);
        return res.status(500).json({ error: "Internal server error" });
    }
}

// to get po's 
export const getPurchaseOrders = async (req, res) => {
    //console.log('User ID from token middleware:', req.user?._id);
    try {
        //console.log('Request user object:', req.user);
        const token = await getAccessToken();
        // const user =  req?.user?._id;
        // console.log('Access Token:', user);
        // const token = await getLatestD365Token(user);

        const d365Base = process.env.D365_URL;
        if (!d365Base) {
            return res.status(500).json({ error: "D365_URL is not configured" });
        }

        //const crossCompany = req.query.crossCompany === "false" ? "false" : "true";
        const url = `${d365Base}data/PurchaseOrderHeadersV2/?cross-company=true&$filter=dataAreaId eq 'USMF'`;

        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });

        if (!response.ok) {
            const d365Err = await readErrorBody(response);
            console.error("D365 fetch POs failed:", d365Err);
            return res.status(response.status).json({
                error: "Failed to fetch POs",
                d365: d365Err,
            });
        }

        const data = await response.json();
        if (!data || !data.value) {
            return res.status(500).json({ error: "Invalid response structure from D365" });
        }

        return res.status(200).json({ count: data.value.length, data: data.value });
    } catch (err) {
        console.error("Unhandled error in getPurchaseOrders:", err);
        return res.status(500).json({ error: "Server Error", details: err.message });
    }
};

const buildLines = (src) => {
    const baseLines = {
        dataAreaId: src.dataAreaId || "usmf",
        PurchaseOrderNumber: src.PurchaseOrderNumber,
        LineNumber: src.LineNumber || 1,
        OrderedPurchaseQuantity: src.OrderedPurchaseQuantity,
        ItemNumber: src.ItemNumber,
        LineDescription: src.LineDescription,
        RequestedDeliveryDate: toIsoDate(src.RequestedDeliveryDate),
        DeliveryAddressLocationId: src.DeliveryAddressLocationId,
        DeliveryAddressStreet: src.DeliveryAddressStreet,
        DeliveryAddressCity: src.DeliveryAddressCity,
        DeliveryAddressZipCode: src.DeliveryAddressZipCode,
        DeliveryAddressCountyId: src.DeliveryAddressCountyId,
        DeliveryAddressCountryRegionId: src.DeliveryAddressCountryRegionId,
        DeliveryAddressCountryRegionISOCode: src.DeliveryAddressCountryRegionISOCode,
        DeliveryAddressName: src.DeliveryAddressName,
        DeliveryAddressDescription: src.DeliveryAddressDescription,
        ReceivingWarehouseId: src.ReceivingWarehouseId,
        ReceivingSiteId: src.ReceivingSiteId,
        PurchasePrice: src.PurchasePrice,
        PurchaseUnitSymbol: src.PurchaseUnitSymbol,
        SalesTaxItemGroupCode: src.SalesTaxItemGroupCode,
        FixedAssetTransactionType: src.FixedAssetTransactionType || "Acquisition",
        CalculateLineAmount: src.CalculateLineAmount || "Yes",
        IsDeliveryAddressPrivate: src.IsDeliveryAddressPrivate || "No",
        IsDeliveryAddressOrderSpecific: src.IsDeliveryAddressOrderSpecific || "No",
        ConfirmedDeliveryDate: toIsoDate(src.ConfirmedDeliveryDate),
        ConfirmedShippingDate: toIsoDate(src.ConfirmedShippingDate),
        RequestedShippingDate: toIsoDate(src.RequestedShippingDate),
        LineAmount: src.LineAmount,
        FormattedDelveryAddress: src.FormattedDelveryAddress || src.FormattedDeliveryAddress,
    };
    return clean(baseLines);
};
// create purchase order lines
export const createPurchaseOrderLines = async (req, res) => {
    try {
        const token = await getAccessToken();
        const company = process.env.D365_COMPANY || "usmf";
        const d365Base = process.env.D365_URL;
        if (!d365Base) {
            return res.status(500).json({ error: "D365_URL is not configured" });
        }
        const lines = buildLines({ ...req.body, dataAreaId: company });
        const required = [
            "PurchaseOrderNumber",
            "LineNumber",
            "OrderedPurchaseQuantity",
            "ItemNumber",
            "LineDescription",
            "RequestedDeliveryDate",
            "ReceivingWarehouseId",
            "ReceivingSiteId",
            "PurchasePrice",
            "PurchaseUnitSymbol",
            "LineAmount",
        ];
        const missing = required.filter((k) => !lines[k]);
        if (missing.length) {
            return res.status(400).json({
                error: "Missing required fields for PO lines",
                details: { missing, payloadPreview: lines },
            });
        }
        const url = `${d365Base}data/PurchaseOrderLinesV2`;
        const lineRes = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token.access_token}`,
                "Content-Type": "application/json",
                Accept: "application/json",
                "OData-Version": "4.0",
                "OData-MaxVersion": "4.0",
                Prefer: "return=representation",
            },
            body: JSON.stringify(lines),
        });
        if (!lineRes.ok) {
            const err = await lineRes.json();
            const d365Err = await readErrorBody(lineRes);
            console.error("D365 create lines failed:", d365Err);
            console.error("Lines payload:", JSON.stringify(lines, null, 2));
            return res.status(lineRes.status).json({
                error: "Failed to create PO Lines",
                d365: d365Err,
                details: err,
            });
        }

        const createdLines = await lineRes.json();
        return res.status(200).json({ message: "PO Lines Created", data: createdLines });

    } catch (error) {
        console.error("Server exception in createPurchaseOrderLines:", error);
        return res.status(500).json({ error: "Server Error", details: error.message });
    }
};

// to get po's lines
export const getPurchaseOrderLines = async (req, res) => {
    try {
        const token = await getAccessToken();
        const d365Base = process.env.D365_URL;

        if (!d365Base) {
            return res.status(500).json({ error: "D365_URL is not configured" });
        }

        const { poNumber } = req.params;

        if (!poNumber) {
            return res.status(400).json({ error: "Missing Purchase Order Number" });
        }

        const encodedPONumber = encodeURIComponent(`'${poNumber}'`);
        // const url = `${d365Base}data/PurchaseOrderLinesV2/?cross-company=true&$filter=PurchaseOrderNumber eq ${encodedPONumber}`;
        const url = `${d365Base}data/PurchaseOrderLinesV2/?cross-company=true&$filter=dataAreaId eq 'USMF' and PurchaseOrderNumber eq ${encodedPONumber}`;
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });

        if (!response.ok) {
            const d365Err = await readErrorBody(response);
            console.error("D365 fetch PO Lines failed:", d365Err);
            return res.status(response.status).json({
                error: "Failed to fetch Purchase Order Lines",
                d365: d365Err,
            });
        }

        const data = await response.json();

        return res.status(200).json({
            message: `Purchase Order Lines fetched for PO: ${poNumber}`,
            data: data.value,
            count: data.value.length,
        });
    } catch (err) {
        console.error("Unhandled error in getPurchaseOrderLines:", err);
        return res.status(500).json({ error: "Server Error", details: err.message });
    }
};

//get all vendors
export const getVendors = async (req, res) => {
    try {
        const token = await getAccessToken();
        const d365Base = process.env.D365_URL;
        if (!d365Base) {
            return res.status(500).json({ error: "D365_URL is not configured" });
        }
        const url = `${d365Base}data/VendorsV2/?cross-company=true&$filter=dataAreaId eq 'USMF'`;
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });
        if (!response.ok) {
            const d365Err = await readErrorBody(response);
            console.error("D365 fetch vendors failed:", d365Err);
            return res.status(response.status).json({
                error: "Failed to fetch vendors",
                d365: d365Err,
            });
        }
        const data = await response.json();
        if (!data || !data.value) {
            return res.status(500).json({ error: "Invalid response structure from D365" });
        }
        return res.status(200).json({ count: data.value.length, data: data.value });
    }
    catch (err) {
        console.error("Unhandled error in getVendors:", err);
        return res.status(500).json({ error: "Server Error", details: err.message });
    }
};