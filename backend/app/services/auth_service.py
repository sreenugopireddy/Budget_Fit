from fastapi import HTTPException


def get_user_id_from_auth(db, auth_id: str) -> str:
    result = (
        db.table("users")
        .select("id")
        .eq("auth_id", auth_id)
        .single()
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")

    return result.data["id"]