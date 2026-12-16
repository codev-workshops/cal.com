-- CreateIndex
CREATE INDEX "AttributeToUser_attributeOptionId_idx" ON "AttributeToUser"("attributeOptionId");

-- CreateIndex
CREATE INDEX "Booking_userId_status_startTime_endTime_idx" ON "Booking"("userId", "status", "startTime", "endTime");
