from contextlib import closing
import sqlite3

from pipeline.handover import history, validate


def test_before_after_and_reasons(tmp_path):
    history(tmp_path)
    with (
        closing(sqlite3.connect(tmp_path / "01_raw.sqlite")) as raw,
        closing(sqlite3.connect(tmp_path / "02_clean.sqlite")) as clean,
    ):
        validate(raw)
        validate(clean)
        assert raw.execute("SELECT COUNT(*) FROM sales").fetchone() == (50000,)
        assert clean.execute(
            "SELECT * FROM reconciliation ORDER BY source"
        ).fetchall() == [
            ("marketing_campaigns", 50, 33, 17),
            ("sales", 50000, 36873, 13127),
        ]
        assert clean.execute("SELECT DISTINCT reason FROM sales_review").fetchall() == [
            ("before_opening",)
        ]
        assert clean.execute(
            "SELECT DISTINCT reason FROM campaigns_review"
        ).fetchall() == [("reversed_dates",)]
        assert clean.execute(
            "SELECT sum(sales_rial) FROM sales_by_month"
        ).fetchone() == (385271309629,)
        assert clean.execute("""SELECT count(*) FROM sales s JOIN branches b USING(branch_id)
                             WHERE s.sale_date < b.opening_date""").fetchone() == (0,)
        assert clean.execute(
            "SELECT sum(estimated_profit_rial) FROM sales_by_brand"
        ).fetchone() == (107973806795,)
        assert clean.execute(
            "SELECT count(*) FROM marketing_campaigns WHERE start_date>end_date"
        ).fetchone() == (0,)
        ids = {r[0] for r in raw.execute("SELECT sale_id FROM sales")}
        assert ids == {
            r[0]
            for r in clean.execute(
                "SELECT sale_id FROM sales UNION SELECT sale_id FROM sales_review"
            )
        }
