from utils.password import hash_password


def generate_password_hash(password: str) -> str:
    return hash_password(password)


if __name__ == "__main__":
    password = input("Enter a password to hash: ")
    hashed_password = generate_password_hash(password)
    print(f"Hashed password: {hashed_password}")
