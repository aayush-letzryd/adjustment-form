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
            <p style="color:#64748b;font-size:14px;margin-bottom:28px;font-family:'DM Sans',sans-serif;">The Hisaab adjustment request and approvals have been securely saved.</p>
            <button onclick="startNewAdjustment()" style="background:#1ab394;color:#fff;border:none;border-radius:8px;padding:10px 28px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;">
                + Process Another Adjustment
            </button>
        </div>
    `,

    elements: [
        // ROW 1: TARGET DETAILS
        {
            type: "panel",
            name: "partner_details_panel",
            title: "1. TARGET DETAILS",
            width: "33%",
            elements: [
                {
                    type: "dropdown",
                    name: "adjustment_level",
                    title: "ADJUSTMENT LEVEL",
                    choices: ["Operator", "Driver", "Operator + Driver", "Individual"],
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
                    name: "partner_name",
                    title: "👤 PARTNER NAME",
                    placeholder: "Enter full name...",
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
                    name: "hisaab_number",
                    title: "🧾 HISAAB NUMBER",
                    placeholder: "Enter target Hisaab ID...",
                    isRequired: true
                }
            ]
        },
        // ROW 2: ADJUSTMENT DETAILS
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
                    type: "checkbox",
                    name: "hisaab_line_items",
                    title: "✅ CONTESTED HISAAB LINE ITEMS",
                    description: "Select which portions of the Hisaab need adjustment",
                    choices: ["Base Rent", "Tolls", "Maintenance / Damages", "Late Fees", "Penalties", "Security Deposit", "Other"],
                    colCount: 2,
                    isRequired: true
                },
                {
                    type: "text",
                    name: "adjustment_date",
                    title: "📅 DATE OF APPLICATION",
                    inputType: "date",
                    defaultValueExpression: "today()",
                    readOnly: true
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
        // ROW 3: APPROVALS & ESCALATION (NEW)
        {
            type: "panel",
            name: "finance_approval_panel",
            title: "3. APPROVALS & ESCALATION",
            width: "34%",
            startWithNewLine: false,
            elements: [
                {
                    type: "dropdown",
                    name: "severity_level",
                    title: "🚨 SEVERITY LEVEL",
                    choices: ["Low", "Medium", "High", "Critical"],
                    isRequired: true
                },
                {
                    type: "dropdown",
                    name: "cost_level",
                    title: "💵 COST LEVEL",
                    choices: ["Minor (< ₹500)", "Moderate (₹500 - ₹2000)", "Major (> ₹2000)"],
                    isRequired: true
                },
                {
                    type: "radiogroup",
                    name: "sent_for_approval",
                    title: "📤 SENT FOR APPROVAL?",
                    choices: ["Yes", "No"],
                    colCount: 2,
                    isRequired: true
                },
                {
                    type: "text",
                    name: "sent_to",
                    title: "👤 SENT TO (NAME)",
                    placeholder: "Enter approver name (e.g., Anurag)...",
                    visibleIf: "{sent_for_approval} = 'Yes'",
                    isRequired: true
                },
                {
                    type: "dropdown",
                    name: "escalate_to",
                    title: "⬆️ ESCALATE TO",
                    choices: ["No Escalation", "Finance Manager", "Ops Head", "City Head"],
                    defaultValue: "No Escalation"
                },
                {
                    type: "comment",
                    name: "submitter_comments",
                    title: "💬 SUBMITTER JUSTIFICATION",
                    placeholder: "Why are you requesting or escalating this adjustment?..."
                },
                {
                    type: "html",
                    html: "<hr style='border:none;border-top:1px dashed #e2e8f0;margin:15px 0;'/>"
                },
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
        // ROW 4: ATTACHMENTS
        {
            type: "panel",
            name: "photo_upload_panel",
            title: "4. ATTACHMENTS & PROOF (OPTIONAL)",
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
                    isRequired: false,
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
// UI Interactions: Mode Selection & Select2 Initialization
// ─────────────────────────────────────────────────────────
$(function () {
    $("#surveyElement").Survey({ model: survey });

    // Handle Radio Button Toggles for New/Edit Mode
    $('input[name="form_mode"]').on('change', function() {
        if ($(this).val() === 'edit') {
            $('#existingRecordSearchContainer').slideDown();
            
            // Fetch records from DB and populate Select2
            fetch('/api/adjustment')
                .then(r => r.json())
                .then(data => {
                    let options = '<option value="">Search by Hisaab Number or Partner...</option>';
                    data.forEach(item => {
                        let identifier = item.hisaab_number ? `Hisaab: ${item.hisaab_number}` : `Partner: ${item.partner_name}`;
                        options += `<option value="${item.id}">#${item.id} - ${identifier} (${item.partner_code})</option>`;
                    });
                    $('#walkinIdInput').html(options).select2({
                        placeholder: "Search by Hisaab Number or Partner...",
                        allowClear: true
                    });
                })
                .catch(err => console.error("Error loading records:", err));

        } else {
            $('#existingRecordSearchContainer').slideUp();
            startNewAdjustment();
        }
    });
});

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
            
            // Parse Hisaab Line Items if it was stored as JSON string
            let parsedLineItems = [];
            try { parsedLineItems = data.hisaab_line_items ? JSON.parse(data.hisaab_line_items) : []; } 
            catch(e) { parsedLineItems = data.hisaab_line_items; }

            var d = {
                adjustment_level:        data.adjustment_level || "",
                partner_name:            data.partner_name,
                partner_code:            data.partner_code,
                driver_id:               data.driver_id || "",
                hisaab_number:           data.hisaab_number || "",
                adjustment_type:         data.adjustment_type,
                hisaab_line_items:       parsedLineItems,
                adjustment_date:         data.adjustment_date,
                enter_amount:            data.enter_amount,
                remittance_towards:      data.remittance_towards || "",
                adjustment_related_to:   data.adjustment_related_to || "",
                remarks:                 data.remarks || "",
                severity_level:          data.severity_level || "",
                cost_level:              data.cost_level || "",
                sent_for_approval:       data.sent_for_approval || "No",
                sent_to:                 data.sent_to || "",
                escalate_to:             data.escalate_to || "No Escalation",
                submitter_comments:      data.submitter_comments || "",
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
        el.textContent = editing ? ("Editing existing adjustment record #" + id) : "Process and track Hisaab adjustments, multiple-choice line items, and multi-level approvals.";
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
        // Preserved Backend Fields
        partner_name:            d.partner_name,
        partner_code:            d.partner_code,
        driver_id:               d.driver_id,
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
        photo:                   extractImage(d.photo),

        // Deprecated Fields (Set to empty to prevent DB Not Null errors)
        partner_number:          "",
        vehicle_number:          "",
        city_name:               "",
        partner_type:            "",

        // NEW Fields
        adjustment_level:        d.adjustment_level,
        hisaab_number:           d.hisaab_number,
        hisaab_line_items:       JSON.stringify(d.hisaab_line_items || []),
        severity_level:          d.severity_level,
        cost_level:              d.cost_level,
        sent_for_approval:       d.sent_for_approval,
        sent_to:                 d.sent_to,
        escalate_to:             d.escalate_to,
        submitter_comments:      d.submitter_comments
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
// New Record (reset everything)
// ─────────────────────────────────────────────────────────
window.startNewAdjustment = function() {
    adjustmentId = null;
    survey.clear(true, true);
    updateFormBanner(false, null);
    $('input[name="form_mode"][value="new"]').prop('checked', true).trigger('change');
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
// Retrieve & Bind Record via Select2 Dropdown
// ─────────────────────────────────────────────────────────
window.retrieveAdjustmentRecord = function() {
    var id = $('#walkinIdInput').val();
    if (!id) {
        alert("Please select an adjustment record from the dropdown.");
        return;
    }
    loadAdjustmentIntoForm(parseInt(id, 10));
};