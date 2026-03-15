import json
import os
import urllib.request
from datetime import datetime, timezone

import boto3

S3_BUCKET_NAME = os.environ["S3_BUCKET_NAME"]
WEATHER_API_URL = os.environ["WEATHER_API_URL"]


def lambda_handler(event, context):
    # 気象庁 area.json を取得
    with urllib.request.urlopen(WEATHER_API_URL, timeout=10) as response:
        data = response.read()

    # S3 に保存 (weather/YYYY/MM/DD/HHmmss.json)
    now = datetime.now(timezone.utc)
    key = now.strftime("weather/%Y/%m/%d/%H%M%S.json")

    s3 = boto3.client("s3")
    s3.put_object(
        Bucket=S3_BUCKET_NAME,
        Key=key,
        Body=data,
        ContentType="application/json",
    )

    print(f"Saved to s3://{S3_BUCKET_NAME}/{key}")
    return {"statusCode": 200, "key": key}
