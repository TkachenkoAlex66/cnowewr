from flask import Flask, render_template, jsonify

app = Flask(__name__)

@app.get("/")
def index():
    return render_template("index.html")

@app.get("/health")
def health():
    return jsonify(status="ok", app="CNOWEWRЕD RED", format=".cnow2")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)