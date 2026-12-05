import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Spinner } from "@astryxdesign/core/Spinner";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";

export default function AdminLoading() {
  return (
    <VStack gap={6}>
      <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
        <VStack gap={2}>
          <Skeleton width={112} height={12} radius="rounded" />
          <Skeleton width={256} height={32} radius="rounded" />
        </VStack>
        <HStack gap={2} vAlign="center">
          <Spinner size="sm" />
          <Text type="supporting" color="secondary">
            Memuat data...
          </Text>
        </HStack>
      </HStack>

      <Grid columns={{ minWidth: 260 }} gap={4}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width="100%" height={192} radius="rounded" />
        ))}
      </Grid>
    </VStack>
  );
}
