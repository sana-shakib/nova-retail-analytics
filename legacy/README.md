# Historical code and data

- [dashboard](dashboard/) holds the old Streamlit application. Run it from the project root using the root requirements only if needed.
- [tools](tools/) holds the historical README and workbook writers. They now write to legacy-overview.md and legacy-tables.xlsx in the working directory. Use an empty working directory.
- [03_Data_Generation](../03_Data_Generation/) keeps the source CSV paths required by both the Python pipeline and the legacy dashboard. Its old generators are independent experiments. Do not run them over existing CSVs.
- [05_SQL_Analysis](../05_SQL_Analysis/) contains historical PostgreSQL queries. The active SQLite transformations are in [clean.sql](../pipeline/clean.sql).
- [tools/connection.py](tools/connection.py) is a legacy environment-based database helper. NOVA V3 uses no database credentials.
- [Database workbook](tables_description.xlsx) documents the historical tables.
