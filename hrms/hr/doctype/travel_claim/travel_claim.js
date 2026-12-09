
// Copyright (c) 2025, Frappe Technologies Pvt. Ltd. and contributors
// For license information, please see license.txt

frappe.ui.form.on("Travel Claim", {
    onload: function (frm) {
        let grid = frm.fields_dict.items.grid;
        grid.cannot_add_rows = true;
    },

    refresh: function (frm) {
        refresh_html(frm);
    },

    employee: function (frm) {
        if (frm.doc.employee) {
            frm.trigger("get_employee_currency");
        }
    },

    get_employee_currency: function (frm) {
        frappe.db.get_value(
            "Salary Structure",
            { employee: frm.doc.employee },
            "currency",
            (r) => {
                if (r.currency) {
                    frm.set_value("currency", r.currency);
                } else {
                    frm.set_value(
                        "currency",
                        erpnext.get_currency(frm.doc.company)
                    );
                }
                frm.refresh_fields();
            }
        );
    },

    currency: function (frm) {
        if (!frm.doc.currency) return;

        let from_currency = frm.doc.currency;
        let company_currency;

        if (!frm.doc.company) {
            company_currency = erpnext.get_currency(
                frappe.defaults.get_default("Company")
            );
        } else {
            company_currency = erpnext.get_currency(frm.doc.company);
        }

        if (from_currency !== company_currency) {
            frm.events.set_exchange_rate(
                frm,
                from_currency,
                company_currency
            );
        } else {
            frm.set_value("exchange_rate", 1.0);
            frm.set_df_property("exchange_rate", "hidden", 1);
            frm.set_df_property("exchange_rate", "description", "");
        }

        frm.refresh_fields();
    },

    set_exchange_rate: function (frm, from_currency, company_currency) {
        frappe.call({
            method: "erpnext.setup.utils.get_exchange_rate",
            args: {
                from_currency: from_currency,
                to_currency: company_currency
            },
            callback: function (r) {
                frm.set_value("exchange_rate", flt(r.message));
                frm.set_df_property("exchange_rate", "hidden", 0);
                frm.set_df_property(
                    "exchange_rate",
                    "description",
                    "1 " + frm.doc.currency + " = [?] " + company_currency
                );
            }
        });
    }
});


frappe.ui.form.on("Travel Claim Item", {

    from_date: function (frm, cdt, cdn) {
        frm.trigger("calculate", cdt, cdn);
    },

    to_date: function (frm, cdt, cdn) {
        frm.trigger("calculate", cdt, cdn);
    },

    no_of_days: function (frm, cdt, cdn) {
        frm.trigger("calculate", cdt, cdn);
    },

    mileage_rate: function (frm, cdt, cdn) {
        frm.trigger("calculate", cdt, cdn);
    },

    distance: function (frm, cdt, cdn) {
        frm.trigger("calculate", cdt, cdn);
    },

    dsa: function (frm, cdt, cdn) {
        frm.trigger("calculate", cdt, cdn);
    },

    calculate: function (frm, cdt, cdn) {
        let row = frappe.get_doc(cdt, cdn);

        // Recalculate number of days using the latest dates
        let no_of_days = flt(row.no_of_days);

        if (row.from_date && row.to_date) {
            let from_date = frappe.datetime.str_to_obj(row.from_date);
            let to_date = frappe.datetime.str_to_obj(row.to_date);

            no_of_days = frappe.datetime.get_day_diff(
                row.to_date,
                row.from_date
            ) + 1;

            if (no_of_days < 0) {
                no_of_days = 0;
            }

            if (no_of_days !== flt(row.no_of_days)) {
                frappe.model.set_value(
                    cdt,
                    cdn,
                    "no_of_days",
                    no_of_days
                );
            }
        }

        // Calculate mileage using the latest user-entered values
        let mileage_amount =
            flt(row.mileage_rate) * flt(row.distance);

        // Calculate DSA amount using the current daily DSA
        let dsa_amount = no_of_days * flt(row.dsa);

        // Always calculate from the source values.
        // Never add mileage to the previous amount.
        let total_amount = dsa_amount + mileage_amount;

        frappe.model.set_value(
            cdt,
            cdn,
            "mileage_amount",
            mileage_amount
        );

        frappe.model.set_value(
            cdt,
            cdn,
            "amount",
            total_amount
        );
    }
});


var refresh_html = function (frm) {
    var journal_entry_status = "";

    if (frm.doc.journal_entry_status) {
        journal_entry_status =
            '<div style="font-style: italic; font-size: 0.8em;">* ' +
            frm.doc.journal_entry_status +
            '</div>';
    }

    if (frm.doc.journal_entry) {
        $(frm.fields_dict.journal_entry_html.wrapper).html(
            '<label class="control-label" style="padding-right: 0px;">Journal Entry</label><br>' +
            '<b><a href="/desk/Form/Journal Entry/' +
            frm.doc.journal_entry +
            '">' +
            frm.doc.journal_entry +
            '</a></b>' +
            journal_entry_status
        );
    }
};
