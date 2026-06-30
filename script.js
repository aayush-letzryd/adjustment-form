/* ═══════════════════════════════════════════════════════════
   LetzRyd Partner Adjustment Portal — script.js
   SurveyJS Form + Metrics Dashboard + Records Table
═══════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────────────────
// SurveyJS Form Definition (Mapped to Adjustment Sheet)
// ─────────────────────────────────────────────────────────
const surveyJson = {
    showQuestionNumbers: "off",
    widthMode: "responsive",

    // Custom completion HTML (shown after a successful submit)
    completedHtml: `
        <div style="text-align:center;padding:48px 24px;">
            <svg style="width:64px;height:64px;color:#1ab394;margin:0 auto 20px;display:block;" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke-linecap="round" stroke-linejoin="round"/>
                <polyline points="22 4 12 14.01 9 11.01" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <h2 style="font-size:22px;font-weight:700;color:#0a1650;margin-bottom:8px;font-family:'Poppins',sans-serif;">Adjustment Recorded Successfully</h2>
            <p style="color:#64748b;font-size:14px;margin-bottom:28px;font-family:'DM Sans',sans-serif;">The adjustment request and finance approvals have been securely saved.</p>
            <button onclick="startNewAdjustment()" style="background:#1ab394;color:#fff;border:none;border-radius:8px;padding:10px 28px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;">
                + Process Another Adjustment
            </button>
        </div>
    `,

    elements: [
        // ROW 1
        {
            type: "panel",
            name: "partner_details_panel",
            title: "1. PARTNER DETAILS",
            width: "33%",
            elements: [
                {
                    type: "text",
                    name: "partner_name",
                    title: "👤 PARTNER NAME",
                    placeholder: "Enter full name...",
                    isRequired: true
                },
                {
                    type: "text",
                    name: "partner_code",
                    title: "🆔 PARTNER CODE",
                    placeholder: "Unique LetzRyd ID...",
                    isRequired: true
                },
                {
                    type: "text",
                    name: "driver_id",
                    title: "🪪 DRIVER ID",
                    inputType: "number",
                    placeholder: "Enter Driver ID (Optional)..."
                },
                {
                    type: "text",
                    name: "partner_number",
                    title: "📞 PARTNER NUMBER",
                    inputType: "tel",
                    placeholder: "+91 10-digit mobile...",
                    isRequired: true
                },
                {
                    type: "text",
                    name: "vehicle_number",
                    title: "🚗 VEHICLE NUMBER",
                    placeholder: "e.g., TS09 EA 1234..."
                },
                {
                    type: "dropdown",
                    name: "city_name",
                    title: "🏙️ CITY NAME",
                    placeholder: "Select operating city...",
                    isRequired: true,
                    choicesByUrl: { url: "/api/cities", valueName: "value", titleName: "text" }
                },
                {
                    type: "radiogroup",
                    name: "partner_type",
                    title: "PARTNER TYPE",
                    choices: ["Individual", "Fleet", "Rental"],
                    colCount: 3,
                    isRequired: true
                }
            ]
        },
        {
            type: "panel",
            name: "adjustment_details_panel",
            title: "2. ADJUSTMENT DETAILS",
            width: "33%",
            startWithNewLine: false,
            elements: [
                {
                    type: "radiogroup",
                    name: "adjustment_type",
                    title: "🔄 ADJUSTMENT TYPE",
                    choices: ["Credit", "Debit", "Waiver"],
                    colCount: 3,
                    isRequired: true
                },
                {
                    type: "text",
                    name: "adjustment_date",
                    title: "📅 ADJUSTMENT DATE",
                    inputType: "date",
                    isRequired: true
                },
                {
                    type: "text",
                    name: "enter_amount",
                    title: "💰 ENTER AMOUNT (₹)",
                    inputType: "number",
                    placeholder: "0.00",
                    isRequired: true
                },
                {
                    type: "text",
                    name: "remittance_towards",
                    title: "REMITTANCE TOWARDS",
                    placeholder: "Reason for remittance..."
                },
                {
                    type: "text",
                    name: "adjustment_related_to",
                    title: "ADJUSTMENT RELATED TO",
                    placeholder: "e.g., Maintenance, Tolls, Penalty..."
                },
                {
                    type: "comment",
                    name: "remarks",
                    title: "📝 REMARKS",
                    placeholder: "Enter detailed adjustment remarks here..."
                }
            ]
        },
        {
            type: "panel",
            name: "finance_approval_panel",
            title: "3. FINANCE & APPROVALS",
            width: "34%",
            startWithNewLine: false,
            elements: [
                {
                    type: "text",
                    name: "first_level_approval_by",
                    title: "👤 FIRST LEVEL APPROVAL BY",
                    placeholder: "Approver name..."
                },
                {
                    type: "radiogroup",
                    name: "finance_team_status",
                    title: "🏦 FINANCE TEAM STATUS",
                    choices: ["Approved", "Pending", "Rejected"],
                    colCount: 3,
                    isRequired: true
                },
                {
                    type: "text",
                    name: "finance_team_remarks",
                    title: "FINANCE TEAM REMARKS",
                    placeholder: "Finance comments..."
                },
                {
                    type: "text",
                    name: "final_level_approval_by",
                    title: "👤 FINAL LEVEL APPROVAL BY",
                    placeholder: "Final approver name..."
                },
                {
                    type: "radiogroup",
                    name: "status",
                    title: "FINAL STATUS",
                    choices: ["Completed", "Hold", "Declined"],
                    colCount: 3,
                    isRequired: true
                }
            ]
        },
        // ROW 2
        {
            type: "panel",
            name: "photo_upload_panel",
            title: "4. ATTACHMENTS & PROOF",
            description: "Upload any receipts, screenshots, or proof related to this adjustment.",
            width: "100%",
            elements: [
                {
                    type: "file",
                    name: "photo",
                    title: "ADJUSTMENT PROOF (PHOTO)",
                    placeholder: "Proof Image\nTap to upload",
                    acceptedTypes: "image/*",
                    storeDataAsText: true,
                    allowCameraAccess: true,
                    width: "25%"
                }
            ]
        }
    ]
};

// ─────────────────────────────────────────────────────────
// Survey instance
// ─────────────────────────────────────────────────────────
const survey = new Survey.Model(surveyJson);
let adjustmentId = null; // null = new record, integer = editing existing

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────
function loadAdjustmentIntoForm(id) {
    fetch("/api/adjustment/" + id)
        .then(function (r) {
            if (!r.ok) throw new Error("Not found");
            return r.json();
        })
        .then(function (data) {
            adjustmentId = id;
            var d = {
                partner_name:            data.partner_name,
                partner_code:            data.partner_code,
                driver_id:               data.driver_id || "",
                partner_number:          data.partner_number,
                vehicle_number:          data.vehicle_number || "",
                city_name:               data.city_name,
                partner_type:            data.partner_type,
                adjustment_type:         data.adjustment_type,
                adjustment_date:         data.adjustment_date,
                enter_amount:            data.enter_amount,
                remittance_towards:      data.remittance_towards || "",
                adjustment_related_to:   data.adjustment_related_to || "",
                remarks:                 data.remarks || "",
                first_level_approval_by: data.first_level_approval_by || "",
                finance_team_status:     data.finance_team_status,
                finance_team_remarks:    data.finance_team_remarks || "",
                final_level_approval_by: data.final_level_approval_by || "",
                status:                  data.status
            };
            survey.data = d;

            updateFormBanner(true, id);
            showTab("form");
            scrollToForm();
        })
        .catch(function () {
            alert("Record #" + id + " not found in database.");
            adjustmentId = null;
            updateFormBanner(false, null);
        });
}

function updateFormBanner(editing, id) {
    var el = document.querySelector(".lr-fch-desc");
    if (el) {
        el.textContent = editing ? ("Editing existing adjustment record #" + id) : "Process and track partner adjustments, remittance details, and multi-level approvals.";
    }
}

function scrollToForm() {
    var el = document.getElementById("surveyElement");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function extractImage(val) {
    if (!val) return null;
    if (Array.isArray(val) && val.length > 0) {
        var first = val[0];
        return (typeof first === "object" && first.content) ? first.content : String(first);
    }
    if (typeof val === "string" && val.startsWith("data:")) return val;
    return null;
}

// ─────────────────────────────────────────────────────────
// Submit handler (API POST/PUT mapped to FastAPI)
// ─────────────────────────────────────────────────────────
survey.onComplete.add(function (sender) {
    var d = sender.data;

    var payload = {
        partner_name:            d.partner_name,
        partner_code:            d.partner_code,
        driver_id:               d.driver_id,
        partner_number:          d.partner_number,
        vehicle_number:          d.vehicle_number,
        city_name:               d.city_name,
        partner_type:            d.partner_type,
        adjustment_type:         d.adjustment_type,
        adjustment_date:         d.adjustment_date,
        enter_amount:            d.enter_amount,
        remittance_towards:      d.remittance_towards,
        adjustment_related_to:   d.adjustment_related_to,
        remarks:                 d.remarks,
        first_level_approval_by: d.first_level_approval_by,
        finance_team_status:     d.finance_team_status,
        finance_team_remarks:    d.finance_team_remarks,
        final_level_approval_by: d.final_level_approval_by,
        status:                  d.status,
        
        // Base64 Images
        photo:                   extractImage(d.photo)
    };

    var url    = adjustmentId ? ("/api/adjustment/" + adjustmentId) : "/api/adjustment";
    var method = adjustmentId ? "PUT" : "POST";

    fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    })
    .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
        return r.json();
    })
    .then(function (result) {
        if (result.success) {
            adjustmentId = null;
            updateFormBanner(false, null);
        } else {
            throw new Error("Server returned success=false");
        }
    })
    .catch(function (err) {
        alert("Failed to save adjustment record: " + err.message);
        survey.clear(true, true);
    });
});

// ─────────────────────────────────────────────────────────
// Initialize SurveyJS into DOM
// ─────────────────────────────────────────────────────────
$(function () {
    $("#surveyElement").Survey({ model: survey });
});

// ─────────────────────────────────────────────────────────
// New Record (reset everything)
// ─────────────────────────────────────────────────────────
window.startNewAdjustment = function() {
    adjustmentId = null;
    survey.clear(true, true);
    updateFormBanner(false, null);
    scrollToForm();
};

// ─────────────────────────────────────────────────────────
// Tabs (Maintains framework for Future Updates)
// ─────────────────────────────────────────────────────────
window.showTab = function(tab) {
    var formTab = document.getElementById("tab-form");
    if (formTab) formTab.style.display = (tab === 'form') ? 'block' : 'none';
};

// ─────────────────────────────────────────────────────────
// Live clock (IST)
// ─────────────────────────────────────────────────────────
function updateClock() {
    var el = document.getElementById("liveClock");
    if (el) {
        el.textContent = new Date().toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: true
        });
    }
}
setInterval(updateClock, 1000);
updateClock();

// ─────────────────────────────────────────────────────────
// Retrieve & Bind Record via Header Search Bar
// ─────────────────────────────────────────────────────────
window.retrieveAdjustmentRecord = function() {
    var idInput = document.getElementById("walkinIdInput");
    if (!idInput || !idInput.value.trim()) {
        alert("Please enter a valid adjustment record ID.");
        return;
    }
    
    var recordId = parseInt(idInput.value.trim(), 10);
    if (isNaN(recordId)) {
        alert("Record ID must be a number.");
        return;
    }
    
    loadAdjustmentIntoForm(recordId);
};