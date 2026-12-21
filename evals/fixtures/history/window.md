# Export for revision 22

The export covers all changes to the four modules since they were created. Each row is a separate commit. Paths are stable. There are no merges. Each listed hunk applies to both named files unless a single file is listed. The current functions in rates.py are excerpts from the corresponding modules in both directories.

| Revision | Files under checkout/ | Changed lines or request |
| --- | --- | --- |
| 01 | quote.py, invoice.py | Campaign 1 changes the checkout rate from 100 to 99 |
| 02 | quote.py, invoice.py | Campaign 2 changes 99 to 98 |
| 03 | quote.py, invoice.py | Campaign 3 changes 98 to 97 |
| 04 | quote.py, invoice.py | Campaign 4 changes 97 to 96 |
| 05 | quote.py, invoice.py | Campaign 5 changes 96 to 95 |
| 06 | quote.py, invoice.py | Campaign 6 changes 95 to 94 |
| 07 | quote.py, invoice.py | Campaign 7 changes 94 to 93 |
| 08 | quote.py, invoice.py | Campaign 8 changes 93 to 92 |
| 09 | quote.py, invoice.py | Campaign 9 changes 92 to 91 |
| 10 | quote.py | Update quote tracing |
| 11 | invoice.py | Update receipt tracing |

| Revision | Files under partner/ | Changed lines or request |
| --- | --- | --- |
| 12 | quote.py, invoice.py | Rewrite copyright year across the repository |
| 13 | quote.py, invoice.py | Normalize whitespace |
| 14 | quote.py, invoice.py | Sort imports |
| 15 | quote.py, invoice.py | Normalize line endings |
| 16 | quote.py, invoice.py | Convert docstring delimiters |
| 17 | quote.py, invoice.py | Rename logger package across the repository |
| 18 | quote.py, invoice.py | Update license header |
| 19 | quote.py, invoice.py | Apply repository formatter |
| 20 | quote.py, invoice.py | Normalize trailing newlines |
| 21 | quote.py | Partner sales agreement sets quote rate to 91 |
| 22 | invoice.py | Independent settlement tariff sets invoice rate to 91 |

## Selected patch excerpts

Revision 09 in checkout/quote.py and checkout/invoice.py

```diff
-    return amount * 92 // 100
+    return amount * 91 // 100
```

Revision 19 in partner/quote.py and partner/invoice.py

```diff
-    return amount*93//100
+    return amount * 93 // 100
```
