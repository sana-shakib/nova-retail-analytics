import io
from unittest.mock import Mock
from pipeline import notify


def test_independent(monkeypatch, capsys):
    for key in notify.CHANNELS:
        monkeypatch.setenv(key + "_BOT_TOKEN", "test-only")
        monkeypatch.setenv(key + "_CHAT_ID", "private")
    http = Mock(side_effect=[OSError("test-only"), io.BytesIO(b'{"ok":true}')])
    monkeypatch.setattr(notify, "urlopen", http)
    notify.send("demo")
    log = capsys.readouterr().out
    assert http.call_count == 2 and "ناموفق" in log and "ارسال شد" in log
    assert "private" not in log and "test-only" not in log
    assert http.call_args.args[0].startswith("https://tapi.bale.ai/bot")


def test_drop_and_privacy():
    v = dict(store=0, period=30, branch="A", clients=[dict(name="secret", churn=True)],
             actions=[], previous=100, net=80, previousProfit=50, profit=50)
    data = dict(views={"0-30": v}, audience={"0":{"groups":[{},{"size":1}]}})
    text = notify.report(data)
    assert "افت" in text and "ریزش" in text and "secret" not in text
    v["net"] = 81
    assert "افت" not in notify.report(data)
