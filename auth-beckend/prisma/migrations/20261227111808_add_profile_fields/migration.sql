-- AlterTable
ALTER TABLE "User" ADD COLUMN     "address" VARCHAR(255),
ADD COLUMN     "city" VARCHAR(100),
ADD COLUMN     "country" VARCHAR(100),
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "phoneNumber" VARCHAR(20),
ADD COLUMN     "zipCode" VARCHAR(20);
