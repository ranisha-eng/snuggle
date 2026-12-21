from fastapi import FastAPI

app = FastAPI(title="Snuggle API")


@app.get("/health")
def health():
    return {"status": "ok"}